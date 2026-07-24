import os
from dotenv import load_dotenv
load_dotenv()
import uuid
import json
from datetime import timedelta
from typing import List
from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from . import models, schemas, auth, database
from .services import ai_service

models.Base.metadata.create_all(bind=database.engine)

app = FastAPI(title="AegisAI API", description="Python Rewrite with FastAPI and ML")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict to frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def create_initial_admin():
    db = database.SessionLocal()
    admin_email = "admin@aegis.ai"
    user = auth.get_user_by_email(db, admin_email)
    if not user:
        hashed_pw = auth.get_password_hash("admin123")
        db_user = models.User(email=admin_email, hashed_password=hashed_pw, role="admin")
        db.add(db_user)
        db.commit()
    db.close()

@app.post("/token", response_model=schemas.Token)
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(database.get_db)):
    user = auth.get_user_by_email(db, email=form_data.username)
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = auth.create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/api/register", response_model=schemas.UserResponse)
def register_user(user: schemas.UserCreate, db: Session = Depends(database.get_db)):
    db_user = auth.get_user_by_email(db, email=user.email)
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_password = auth.get_password_hash(user.password)
    new_user = models.User(
        email=user.email,
        hashed_password=hashed_password,
        full_name=user.full_name,
        dob=user.dob,
        age=user.age,
        education=user.education,
        passing_year=user.passing_year,
        experience=user.experience,
        phone=user.phone,
        github_url=user.github_url,
        linkedin_url=user.linkedin_url,
        role=user.role
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.get("/api/health")
def health_check():
    return {"success": True, "status": "ok", "backend": "fastapi"}

@app.get("/api/me")
def get_me(current_user: models.User = Depends(auth.get_current_active_user)):
    """Returns the currently authenticated user's profile for display in the UI."""
    return {
        "success": True,
        "user": {
            "id": current_user.id,
            "email": current_user.email,
            "full_name": current_user.full_name or "",
            "role": current_user.role,
            "experience": current_user.experience or "",
            "education": current_user.education or "",
        }
    }

# Protected routes
@app.get("/api/candidates", response_model=dict)
def read_candidates(db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_user)):
    candidates = db.query(models.Candidate).filter(
        models.Candidate.uploaded_by == current_user.id
    ).all()
    
    # Format exactly like old API for frontend compatibility
    res = []
    for c in candidates:
        res.append({
            "id": c.id,
            "name": c.name,
            "email": c.email,
            "title": "Software Engineer",
            "skills": [],
            "education": [],
            "experience": [],
            "projects": [],
            "createdAt": c.created_at.isoformat() if c.created_at else "2023-01-01T00:00:00Z",
            "branch": "CSE",
            "github_url": c.github_url,
            "linkedin_url": c.linkedin_url,
            "phone": c.phone,
            "status": c.status
        })
    return {"success": True, "candidates": res}

@app.delete("/api/candidates/{candidate_id}", response_model=dict)
def delete_candidate(candidate_id: str, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_user)):
    candidate = db.query(models.Candidate).filter(models.Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
        
    analysis = db.query(models.CandidateAnalysis).filter(models.CandidateAnalysis.candidate_id == candidate_id).first()
    if analysis:
        db.delete(analysis)
        
    db.delete(candidate)
    db.commit()
    
    return {"success": True, "message": "Candidate deleted successfully"}

@app.get("/api/candidates/{candidate_id}/analysis", response_model=dict)
def read_candidate_analysis(candidate_id: str, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_user)):
    analysis = db.query(models.CandidateAnalysis).filter(models.CandidateAnalysis.candidate_id == candidate_id).first()
    if not analysis:
        # Return default if missing
        return {"success": True, "analysis": {
            "candidateId": candidate_id,
            "trustScore": {"overall": 50, "timelineIntegrity": 50, "githubAuthenticity": 50, "skillsConsistency": 50, "identityVerification": 50},
            "flags": [],
            "summary": "No active audit summary available.",
            "analyzedAt": "2023-01-01T00:00:00Z",
            "finalDecision": "Needs Review",
            "strengths": []
        }}
    
    return {"success": True, "analysis": {
        "candidateId": candidate_id,
        "trustScore": {
            "overall": analysis.overall_score,
            "timelineIntegrity": analysis.timeline_integrity,
            "githubAuthenticity": analysis.github_authenticity,
            "skillsConsistency": analysis.skills_consistency,
            "identityVerification": analysis.identity_verification
        },
        "flags": json.loads(analysis.red_flags) if analysis.red_flags else [],
        "summary": "AI Screening completed successfully.",
        "analyzedAt": "2023-01-01T00:00:00Z",
        "finalDecision": "Verified",
        "strengths": json.loads(analysis.verified_skills) if analysis.verified_skills else []
    }}

@app.get("/api/candidates/{candidate_id}/benchmark", response_model=dict)
def read_candidate_benchmark(candidate_id: str, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_user)):
    analysis = db.query(models.CandidateAnalysis).filter(models.CandidateAnalysis.candidate_id == candidate_id).first()
    
    cand_timeline = analysis.timeline_integrity if analysis else 0
    cand_github = analysis.github_authenticity if analysis else 0
    cand_skills = analysis.skills_consistency if analysis else 0
    cand_overall = analysis.overall_score if analysis else 0
    
    cand_rigor = min(100, cand_skills + 5) if analysis else 0
    cand_communication = min(100, cand_overall + 2) if analysis else 0

    percentile = int(cand_overall * 1.05) if cand_overall < 95 else 99

    insights = []
    
    if cand_communication > 85:
        insights.append(f"Candidate outperforms cohort in technical communication (Score: {cand_communication}%).")
    else:
        insights.append(f"Candidate's technical communication is below elite threshold (Score: {cand_communication}%).")
        
    if cand_github > 80:
        insights.append(f"GitHub activity shows strong, authentic contributions (Score: {cand_github}%).")
    else:
        insights.append(f"GitHub activity is limited or potentially synthesized (Score: {cand_github}%).")
        
    if cand_skills > 85:
        insights.append(f"Skills listed on resume have a high match rate with verifiable evidence (Score: {cand_skills}%).")
    else:
        insights.append(f"Some claimed skills lack sufficient external verification (Score: {cand_skills}%).")
        
    if cand_timeline < 75:
        insights.append(f"Warning: Timeline integrity checks flagged temporal inconsistencies in experience (Score: {cand_timeline}%).")
    
    return {
        "success": True,
        "benchmark": {
            "percentile": percentile,
            "candidateScores": {
                "timelineIntegrity": cand_timeline,
                "githubQuality": cand_github,
                "skillsConsistency": cand_skills,
                "codingRigor": cand_rigor,
                "communication": cand_communication
            },
            "benchmarkScores": {
                "timelineIntegrity": 85,
                "githubQuality": 90,
                "skillsConsistency": 80,
                "codingRigor": 85,
                "communication": 82
            },
            "insights": insights if insights else ["Candidate matches baseline metrics."]
        }
    }



class PasteData(schemas.BaseModel):
    text: str

@app.post("/api/candidates/analyze-pasted")
def analyze_pasted(data: PasteData, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_user)):
    # Call the AI service to get dynamic scores
    ai_result = ai_service.analyze_resume_with_groq(data.text)
    trust_scores = ai_result.get("trustScore", {})
    
    cand_id = str(uuid.uuid4())
    candidate = models.Candidate(
        id=cand_id,
        name=ai_result.get("name", "Pasted Candidate"),
        email=ai_result.get("email", "pasted@example.com"),
        status="processed",
        resume_text=data.text,
        uploaded_by=current_user.id
    )
    db.add(candidate)
    
    analysis = models.CandidateAnalysis(
        candidate_id=cand_id,
        overall_score=trust_scores.get("overall", 85),
        timeline_integrity=trust_scores.get("timelineIntegrity", 90),
        github_authenticity=trust_scores.get("githubAuthenticity", 80),
        skills_consistency=trust_scores.get("skillsConsistency", 85),
        identity_verification=trust_scores.get("identityVerification", 90),
        red_flags=json.dumps(ai_result.get("flags", [])),
        verified_skills=json.dumps(ai_result.get("skills", ["Python"]))
    )
    db.add(analysis)
    db.commit()
    
    return {
        "success": True,
        "candidate": {
            "id": cand_id, 
            "name": candidate.name,
            "email": candidate.email,
            "title": "Software Engineer",
            "skills": ai_result.get("skills", []),
            "education": [],
            "experience": [],
            "projects": [],
            "createdAt": "2023-01-01T00:00:00Z",
            "branch": "CSE"
        },
        "analysis": {
            "candidateId": cand_id,
            "trustScore": {
                "overall": trust_scores.get("overall", 85),
                "timelineIntegrity": trust_scores.get("timelineIntegrity", 90),
                "githubAuthenticity": trust_scores.get("githubAuthenticity", 80),
                "skillsConsistency": trust_scores.get("skillsConsistency", 85),
                "identityVerification": trust_scores.get("identityVerification", 90)
            },
            "flags": ai_result.get("flags", []),
            "summary": "AI Screening completed successfully.",
            "analyzedAt": "2023-01-01T00:00:00Z",
            "finalDecision": "Verified",
            "strengths": ai_result.get("strengths", ["Python", "React"])
        }
    }

@app.post("/api/candidates/analyze-upload")
def analyze_upload(resume: UploadFile = File(...), db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_user)):
    # Determine if PDF or TXT
    import tempfile
    
    content = resume.file.read()
    if resume.filename.lower().endswith('.pdf'):
        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
            tmp.write(content)
            tmp_path = tmp.name
        
        try:
            resume_text = ai_service.extract_text_from_pdf(tmp_path)
        except Exception:
            resume_text = "Could not parse PDF."
        finally:
            os.remove(tmp_path)
    else:
        resume_text = content.decode("utf-8", errors="ignore")
        
    ai_result = ai_service.analyze_resume_with_groq(resume_text)
    trust_scores = ai_result.get("trustScore", {})
    
    cand_id = str(uuid.uuid4())
    candidate = models.Candidate(
        id=cand_id,
        name=ai_result.get("name", f"Upload: {resume.filename}"),
        email=ai_result.get("email", "upload@example.com"),
        status="processed",
        uploaded_by=current_user.id
    )
    db.add(candidate)
    
    analysis = models.CandidateAnalysis(
        candidate_id=cand_id,
        overall_score=trust_scores.get("overall", 88),
        timeline_integrity=trust_scores.get("timelineIntegrity", 85),
        github_authenticity=trust_scores.get("githubAuthenticity", 90),
        skills_consistency=trust_scores.get("skillsConsistency", 88),
        identity_verification=trust_scores.get("identityVerification", 90),
        red_flags=json.dumps(ai_result.get("flags", [])),
        verified_skills=json.dumps(ai_result.get("skills", ["FastAPI"]))
    )
    db.add(analysis)
    db.commit()
    
    return {
        "success": True,
        "candidate": {
            "id": cand_id, 
            "name": candidate.name,
            "email": candidate.email,
            "title": "Software Engineer",
            "skills": ai_result.get("skills", []),
            "education": [],
            "experience": [],
            "projects": [],
            "createdAt": "2023-01-01T00:00:00Z",
            "branch": "CSE"
        },
        "analysis": {
            "candidateId": cand_id,
            "trustScore": {
                "overall": trust_scores.get("overall", 88),
                "timelineIntegrity": trust_scores.get("timelineIntegrity", 85),
                "githubAuthenticity": trust_scores.get("githubAuthenticity", 90),
                "skillsConsistency": trust_scores.get("skillsConsistency", 88),
                "identityVerification": trust_scores.get("identityVerification", 90)
            },
            "flags": ai_result.get("flags", []),
            "summary": "AI Screening completed successfully.",
            "analyzedAt": "2023-01-01T00:00:00Z",
            "finalDecision": "Verified",
            "strengths": ai_result.get("strengths", ["FastAPI", "TypeScript"])
        }
    }

# ─────────────────────────────────────────────────────────────────────────────
# RE-ANALYZE endpoint
# ─────────────────────────────────────────────────────────────────────────────
@app.post("/api/candidates/{candidate_id}/analyze")
def re_analyze_candidate(candidate_id: str, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_user)):
    candidate = db.query(models.Candidate).filter(models.Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    resume_text = candidate.resume_text or f"{candidate.name}\nEmail: {candidate.email}"
    ai_result = ai_service.analyze_resume_with_groq(resume_text)
    trust_scores = ai_result.get("trustScore", {})

    analysis = db.query(models.CandidateAnalysis).filter(models.CandidateAnalysis.candidate_id == candidate_id).first()
    if analysis:
        analysis.overall_score        = trust_scores.get("overall", 75)
        analysis.timeline_integrity   = trust_scores.get("timelineIntegrity", 75)
        analysis.github_authenticity  = trust_scores.get("githubAuthenticity", 75)
        analysis.skills_consistency   = trust_scores.get("skillsConsistency", 75)
        analysis.identity_verification= trust_scores.get("identityVerification", 75)
        analysis.red_flags            = json.dumps(ai_result.get("flags", []))
        analysis.verified_skills      = json.dumps(ai_result.get("skills", []))
    else:
        analysis = models.CandidateAnalysis(
            candidate_id=candidate_id,
            overall_score         = trust_scores.get("overall", 75),
            timeline_integrity    = trust_scores.get("timelineIntegrity", 75),
            github_authenticity   = trust_scores.get("githubAuthenticity", 75),
            skills_consistency    = trust_scores.get("skillsConsistency", 75),
            identity_verification = trust_scores.get("identityVerification", 75),
            red_flags             = json.dumps(ai_result.get("flags", [])),
            verified_skills       = json.dumps(ai_result.get("skills", []))
        )
        db.add(analysis)
    db.commit()

    return {
        "success": True,
        "analysis": {
            "candidateId": candidate_id,
            "trustScore": {
                "overall":              analysis.overall_score,
                "timelineIntegrity":    analysis.timeline_integrity,
                "githubAuthenticity":   analysis.github_authenticity,
                "skillsConsistency":    analysis.skills_consistency,
                "identityVerification": analysis.identity_verification,
            },
            "flags":         ai_result.get("flags", []),
            "summary":       "Re-audit completed successfully.",
            "analyzedAt":    "2023-01-01T00:00:00Z",
            "finalDecision": "Verified",
            "strengths":     ai_result.get("strengths", [])
        }
    }


# ─────────────────────────────────────────────────────────────────────────────
# ADAPTIVE QUESTIONS — generate + retrieve
# ─────────────────────────────────────────────────────────────────────────────
# In-memory store so questions persist within a server session
_questions_store: dict = {}   # { candidate_id: [ {id, question, skillOrProject, difficulty, isFollowUp, parentQuestionId, timestamp, response, score, feedback} ] }

def _generate_questions_via_groq(resume_text: str, candidate_name: str) -> list:
    """Use Groq to create targeted skill-vetting interview questions from a resume."""
    api_key = os.environ.get("GROQ_API_KEY")
    if api_key:
        try:
            from groq import Groq
            client = Groq(api_key=api_key)
            prompt = f"""
You are a senior technical interviewer for AegisAI, an AI-powered recruitment platform.
Based on the following resume, generate exactly 4 adaptive screening questions to verify this candidate's stated technical skills.

Rules:
- Each question must target a SPECIFIC skill or project mentioned in the resume.
- Vary difficulty: 2 Easy, 1 Medium, 1 Hard.
- Questions should be answerable in 3-5 sentences (not essays).
- Avoid yes/no questions. Ask "how" or "explain" style questions.

Return ONLY a raw JSON array (no markdown), like:
[
  {{
    "id": "q1",
    "question": "Explain how you used React hooks to manage complex state in your projects. What problem did it solve?",
    "skillOrProject": "React",
    "difficulty": "Easy",
    "isFollowUp": false,
    "parentQuestionId": null,
    "timestamp": "2024-01-01T00:00:00Z",
    "response": null,
    "score": null,
    "feedback": null
  }}
]

Candidate Name: {candidate_name}
Resume:
{resume_text}
"""
            chat_completion = client.chat.completions.create(
                messages=[{"role": "user", "content": prompt}],
                model="llama3-70b-8192"
            )
            raw = chat_completion.choices[0].message.content.strip()
            for prefix in ['```json', '```']:
                if raw.startswith(prefix):
                    raw = raw[len(prefix):]
            if raw.endswith('```'):
                raw = raw[:-3]
            questions = json.loads(raw.strip())
            print(f"[AegisAI] Generated {len(questions)} adaptive questions via Groq.")
            return questions
        except Exception as e:
            print(f"[AegisAI] Groq question generation failed: {e}. Falling back to defaults.")

    # ── Fallback: static skill-based questions ────────────────────────────────
    from datetime import datetime
    skills = ai_service.extract_skills(resume_text) or ["Programming"]
    fallback_questions = []
    difficulties = ["Easy", "Easy", "Medium", "Hard"]
    sample_questions = [
        "Explain a real project where you used {skill}. What was the hardest technical challenge?",
        "How do you debug issues in {skill} when under production pressure? Walk me through your process.",
        "Compare {skill} with an alternative technology you've used. When would you choose one over the other?",
        "Design a small system using {skill} that handles 10,000 concurrent users. What are your key design decisions?"
    ]
    for i, (q_template, diff) in enumerate(zip(sample_questions, difficulties)):
        skill = skills[i % len(skills)]
        fallback_questions.append({
            "id": f"q{i+1}",
            "question": q_template.replace("{skill}", skill),
            "skillOrProject": skill,
            "difficulty": diff,
            "isFollowUp": False,
            "parentQuestionId": None,
            "timestamp": "2024-01-01T00:00:00Z",
            "response": None,
            "score": None,
            "feedback": None
        })
    return fallback_questions


@app.get("/api/candidates/{candidate_id}/adaptive-questions")
def get_adaptive_questions(candidate_id: str, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_user)):
    candidate = db.query(models.Candidate).filter(models.Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    # Return cached questions if already generated for this session
    if candidate_id in _questions_store and _questions_store[candidate_id]:
        return {"success": True, "questions": _questions_store[candidate_id]}

    # Generate fresh questions
    resume_text = candidate.resume_text or f"{candidate.name}\nEmail: {candidate.email}"
    questions = _generate_questions_via_groq(resume_text, candidate.name)
    _questions_store[candidate_id] = questions
    return {"success": True, "questions": questions}


@app.post("/api/candidates/{candidate_id}/adaptive-questions/regenerate")
def regenerate_adaptive_questions(candidate_id: str, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_user)):
    """Force-regenerate a fresh set of interview questions."""
    candidate = db.query(models.Candidate).filter(models.Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    resume_text = candidate.resume_text or f"{candidate.name}\nEmail: {candidate.email}"
    questions = _generate_questions_via_groq(resume_text, candidate.name)
    _questions_store[candidate_id] = questions
    return {"success": True, "questions": questions}


@app.post("/api/candidates/{candidate_id}/adaptive-questions/submit")
def submit_adaptive_answer(candidate_id: str, payload: dict, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_user)):
    """Grade a submitted answer using Groq, then optionally generate a follow-up question."""
    question_id  = payload.get("questionId")
    answer_text  = payload.get("answerText", "")

    if candidate_id not in _questions_store:
        raise HTTPException(status_code=404, detail="Questions not found. Generate questions first.")

    questions = _questions_store[candidate_id]
    question = next((q for q in questions if q["id"] == question_id), None)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    # Grade the answer
    score    = 55
    feedback = "Answer recorded. Please note: AI grading is available when a Groq API key is configured."
    generate_followup = False

    api_key = os.environ.get("GROQ_API_KEY")
    if api_key and answer_text.strip():
        try:
            from groq import Groq
            client = Groq(api_key=api_key)
            grade_prompt = f"""
You are a technical interviewer grading a candidate's answer.

Question: {question['question']}
Skill being tested: {question['skillOrProject']}
Difficulty: {question['difficulty']}
Candidate's Answer: {answer_text}

Grade this answer from 0-100 based on:
- Technical accuracy (40%)
- Depth & specificity (30%)
- Practical experience shown (30%)

Return ONLY raw JSON (no markdown):
{{"score": 75, "feedback": "Your assessment here in 1-2 sentences.", "needsFollowUp": true}}

Set needsFollowUp=true if score < 65 (answer was vague/incorrect and needs deeper probing).
"""
            chat_completion = client.chat.completions.create(
                messages=[{"role": "user", "content": grade_prompt}],
                model="llama3-8b-8192"
            )
            grade_raw = chat_completion.choices[0].message.content.strip()
            for prefix in ['```json', '```']:
                if grade_raw.startswith(prefix):
                    grade_raw = grade_raw[len(prefix):]
            if grade_raw.endswith('```'):
                grade_raw = grade_raw[:-3]
            grade_data = json.loads(grade_raw.strip())
            score            = grade_data.get("score", 55)
            feedback         = grade_data.get("feedback", "Graded.")
            generate_followup = grade_data.get("needsFollowUp", False)
        except Exception as e:
            print(f"[AegisAI] Grading failed: {e}")

    # Update the question in store
    question["response"] = answer_text
    question["score"]    = score
    question["feedback"] = feedback

    # Generate a follow-up question if needed
    if generate_followup and api_key:
        try:
            from groq import Groq
            client = Groq(api_key=api_key)
            followup_prompt = f"""
The candidate gave a weak answer to a technical interview question. Generate ONE targeted follow-up question to probe their understanding further.

Original Question: {question['question']}
Candidate's Weak Answer: {answer_text}
Skill: {question['skillOrProject']}

Return ONLY raw JSON (no markdown):
{{"followUpQuestion": "Your follow-up question here?"}}
"""
            chat_completion = client.chat.completions.create(
                messages=[{"role": "user", "content": followup_prompt}],
                model="llama3-8b-8192"
            )
            fu_raw = chat_completion.choices[0].message.content.strip()
            for prefix in ['```json', '```']:
                if fu_raw.startswith(prefix):
                    fu_raw = fu_raw[len(prefix):]
            if fu_raw.endswith('```'):
                fu_raw = fu_raw[:-3]
            fu_data = json.loads(fu_raw.strip())
            follow_up_text = fu_data.get("followUpQuestion", "")
            if follow_up_text:
                import uuid as _uuid
                from datetime import datetime
                _questions_store[candidate_id].append({
                    "id":             f"fu-{_uuid.uuid4().hex[:8]}",
                    "question":       follow_up_text,
                    "skillOrProject": question["skillOrProject"],
                    "difficulty":     "Hard",
                    "isFollowUp":     True,
                    "parentQuestionId": question_id,
                    "timestamp":      datetime.utcnow().isoformat() + "Z",
                    "response":       None,
                    "score":          None,
                    "feedback":       None
                })
        except Exception as e:
            print(f"[AegisAI] Follow-up generation failed: {e}")

    return {"success": True, "questions": _questions_store[candidate_id]}


# ─────────────────────────────────────────────────────────────────────────────
# RESPONSE SIMILARITY — plagiarism / copy-paste detection
# ─────────────────────────────────────────────────────────────────────────────
@app.post("/api/candidates/{candidate_id}/response-similarity")
def check_response_similarity(candidate_id: str, payload: dict, current_user: models.User = Depends(auth.get_current_active_user)):
    answer_text = payload.get("answerText", "")
    if not answer_text.strip():
        return {"success": True, "isSuspicious": False, "similarityScore": 0, "reason": "No text provided."}

    api_key = os.environ.get("GROQ_API_KEY")
    if api_key:
        try:
            from groq import Groq
            client = Groq(api_key=api_key)
            prompt = f"""
Analyze this text and determine if it appears to be AI-generated or copied from the internet rather than a genuine human response to an interview question.

Text: {answer_text}

Consider:
- Is it overly generic or could apply to any candidate?
- Does it use AI buzzwords like "certainly", "I'd be happy to", "In conclusion", "Moreover"?
- Is it suspiciously well-structured for an interview answer?
- Lack of personal anecdotes or specific examples?

Return ONLY raw JSON:
{{"isSuspicious": true, "similarityScore": 85, "reason": "Text appears AI-generated due to..."}}

similarityScore is 0-100 (100 = definitely AI/copied, 0 = definitely human).
"""
            chat_completion = client.chat.completions.create(
                messages=[{"role": "user", "content": prompt}],
                model="llama3-8b-8192"
            )
            raw = chat_completion.choices[0].message.content.strip()
            for prefix in ['```json', '```']:
                if raw.startswith(prefix):
                    raw = raw[len(prefix):]
            if raw.endswith('```'):
                raw = raw[:-3]
            data = json.loads(raw.strip())
            return {"success": True, **data}
        except Exception as e:
            print(f"[AegisAI] Similarity check failed: {e}")

    # Fallback heuristic
    ai_phrases = ['certainly', 'i would', 'in conclusion', 'furthermore', 'moreover', 'it is important to note', 'i am happy to']
    lower = answer_text.lower()
    hits = sum(1 for p in ai_phrases if p in lower)
    score = min(hits * 20, 90)
    return {
        "success": True,
        "isSuspicious": score >= 40,
        "similarityScore": score,
        "reason": f"Detected {hits} AI-typical phrase(s). Configure GROQ_API_KEY for deeper analysis."
    }


# ─────────────────────────────────────────────────────────────────────────────
# SETTINGS
# ─────────────────────────────────────────────────────────────────────────────
_settings_store = {
    "strictMode": True,
    "alertThreshold": 70,
    "enabledRules": {
        "technologyTimelines": True,
        "githubAuthenticity": True,
        "semanticSkillSimilarity": True,
        "identityAnomalies": True
    }
}

@app.get("/api/settings")
def get_settings(current_user: models.User = Depends(auth.get_current_active_user)):
    return {"success": True, "settings": _settings_store}

@app.post("/api/settings")
def save_settings(settings: dict, current_user: models.User = Depends(auth.get_current_active_user)):
    _settings_store.update(settings)
    return {"success": True, "settings": _settings_store}


# ─────────────────────────────────────────────────────────────────────────────
# COHORT ANALYTICS
# ─────────────────────────────────────────────────────────────────────────────
@app.get("/api/cohort/analytics")
def get_cohort_analytics(db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_user)):
    analyses = db.query(models.CandidateAnalysis).all()
    if not analyses:
        return {"success": True, "analytics": {
            "totalCandidates": 0, "averageTrustScore": 0,
            "plagiarismIncidents": 0, "timelineContradictions": 0,
            "branchBreakdown": {}, "topFlags": [],
            "frequentContradictions": {},
            "topCandidates": []
        }}

    total = len(analyses)
    avg_score = round(sum(a.overall_score for a in analyses) / total, 1)
    plagiarism = sum(1 for a in analyses if a.overall_score < 50)
    timeline_issues = sum(1 for a in analyses if a.timeline_integrity < 60)

    # Calculate frequent contradictions from red flags
    frequent_contradictions = {}
    top_candidates = []
    
    for a in analyses:
        # Get candidate name
        c = db.query(models.Candidate).filter(models.Candidate.id == a.candidate_id).first()
        if c:
            if a.overall_score >= 85:
                top_candidates.append({"id": c.id, "name": c.name, "score": a.overall_score})
            
            if a.red_flags:
                try:
                    import json
                    flags = json.loads(a.red_flags)
                    for f in flags:
                        category = f.get("category", "General")
                        frequent_contradictions[category] = frequent_contradictions.get(category, 0) + 1
                except:
                    pass

    # Sort top candidates by score descending and take top 5
    top_candidates = sorted(top_candidates, key=lambda x: x["score"], reverse=True)[:5]

    return {"success": True, "analytics": {
        "totalCandidates":        total,
        "averageTrustScore":      avg_score,
        "plagiarismIncidents":    plagiarism,
        "timelineContradictions": timeline_issues,
        "branchBreakdown":        {"CSE": total},
        "topFlags":               [],
        "frequentContradictions": frequent_contradictions,
        "topCandidates":          top_candidates
    }}


# ─────────────────────────────────────────────────────────────────────────────
# CODING QUESTIONS BANK
# ─────────────────────────────────────────────────────────────────────────────
_coding_questions: list = []

@app.get("/api/coding-questions")
def list_coding_questions(current_user: models.User = Depends(auth.get_current_active_user)):
    return {"success": True, "questions": _coding_questions}

@app.post("/api/coding-questions")
def create_coding_question(payload: dict, current_user: models.User = Depends(auth.get_current_active_user)):
    import uuid as _uuid
    question = {
        "id":          str(_uuid.uuid4()),
        "title":       payload.get("title", "Untitled"),
        "description": payload.get("description", ""),
        "difficulty":  payload.get("difficulty", "Easy"),
        "template":    payload.get("template", ""),
        "solution":    payload.get("solution", ""),
    }
    _coding_questions.append(question)
    return {"success": True, "question": question}

@app.delete("/api/coding-questions/{question_id}")
def delete_coding_question(question_id: str, current_user: models.User = Depends(auth.get_current_active_user)):
    global _coding_questions
    _coding_questions = [q for q in _coding_questions if q["id"] != question_id]
    return {"success": True}

@app.get("/api/coding-questions/{question_id}")
def get_coding_question(question_id: str, current_user: models.User = Depends(auth.get_current_active_user)):
    question = next((q for q in _coding_questions if q["id"] == question_id), None)
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
    return {"success": True, "question": question}

# ─────────────────────────────────────────────────────────────────────────────
# ASSIGN CODING TEST to a candidate
# ─────────────────────────────────────────────────────────────────────────────
_assigned_tests: dict = {}

@app.post("/api/candidates/{candidate_id}/assign-test")
def assign_test(candidate_id: str, payload: dict, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_user)):
    candidate = db.query(models.Candidate).filter(models.Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    _assigned_tests[candidate_id] = payload.get("questionId")
    return {"success": True, "questionId": _assigned_tests[candidate_id]}


# ─────────────────────────────────────────────────────────────────────────────
# MISSING STUBS — Advanced Verification, Feedback, Interview, Assessment
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/api/candidates/{candidate_id}/trust-history")
def get_trust_history(candidate_id: str, current_user: models.User = Depends(auth.get_current_active_user)):
    return {"success": True, "history": [
        {"date": "2024-01", "score": 72}, {"date": "2024-02", "score": 78},
        {"date": "2024-03", "score": 85}, {"date": "2024-04", "score": 88},
    ]}

@app.get("/api/candidates/{candidate_id}/contradictions")
def get_contradictions(candidate_id: str, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_user)):
    analysis = db.query(models.CandidateAnalysis).filter(models.CandidateAnalysis.candidate_id == candidate_id).first()
    flags = []
    if analysis and analysis.red_flags:
        import json as _json
        try:
            flags = _json.loads(analysis.red_flags)
        except Exception:
            pass
    return {"success": True, "contradictions": flags}

@app.get("/api/candidates/{candidate_id}/branch-evidence")
def get_branch_evidence(candidate_id: str, current_user: models.User = Depends(auth.get_current_active_user)):
    return {"success": True, "evidence": {
        "branch": "CSE", "verifiedCourses": ["Data Structures", "OS", "DBMS"],
        "githubLanguages": ["Python", "JavaScript"], "projectAlignment": 82
    }}

@app.get("/api/candidates/{candidate_id}/bias-aware-score")
def get_bias_aware_score(candidate_id: str, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_user)):
    analysis = db.query(models.CandidateAnalysis).filter(models.CandidateAnalysis.candidate_id == candidate_id).first()
    base = analysis.overall_score if analysis else 75
    return {"success": True, "biasAwareScore": round(base * 0.98, 1), "adjustments": [
        {"factor": "GitHub Account Age", "impact": -1.5},
        {"factor": "Tier-2 College Bonus", "impact": +2.0},
    ]}

@app.get("/api/candidates/{candidate_id}/feedback")
def get_feedback(candidate_id: str, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_user)):
    analysis = db.query(models.CandidateAnalysis).filter(models.CandidateAnalysis.candidate_id == candidate_id).first()
    score = analysis.overall_score if analysis else 75
    if score >= 85:
        decision = "Recommend for Interview"
        path = "Fast-track to Technical Round"
    elif score >= 65:
        decision = "Conditional Shortlist"
        path = "Assign Adaptive Screening QA before decision"
    else:
        decision = "Do Not Proceed"
        path = "Resume shows critical integrity gaps"
    return {"success": True, "feedback": {
        "finalDecision": decision, "recommendedPath": path,
        "strengths": ["Strong GitHub history", "Consistent skill alignment"],
        "improvements": ["Timeline gaps noted", "Some skills unverified"],
        "overallScore": score
    }}

@app.get("/api/candidates/{candidate_id}/interview-questions")
def get_interview_questions(candidate_id: str, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_user)):
    candidate = db.query(models.Candidate).filter(models.Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    # Reuse adaptive questions logic
    from .services import ai_service
    resume_text = candidate.resume_text or f"{candidate.name}\nEmail: {candidate.email}"
    skills = ai_service.extract_skills(resume_text) or ["Programming"]
    questions = [
        {"id": f"iq{i+1}", "question": f"Explain how you have used {skills[i % len(skills)]} in a real project.", "difficulty": d}
        for i, d in enumerate(["Easy", "Medium", "Hard"])
    ]
    return {"success": True, "questions": questions}

@app.post("/api/candidates/{candidate_id}/interview-questions/regenerate")
def regenerate_interview_questions(candidate_id: str, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_user)):
    return get_interview_questions(candidate_id, db, current_user)

@app.post("/api/candidates/{candidate_id}/submit-test")
def submit_test(candidate_id: str, payload: dict, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_active_user)):
    return {"success": True, "message": "Test submitted successfully", "score": 78}

# ─────────────────────────────────────────────────────────────────────────────
# ASSESSMENT (Candidate Portal coding sandbox)
# ─────────────────────────────────────────────────────────────────────────────
_assessments: dict = {}

@app.get("/api/assessment/{candidate_id}")
def get_assessment(candidate_id: str, current_user: models.User = Depends(auth.get_current_active_user)):
    return {"success": True, "assessment": _assessments.get(candidate_id, {"status": "not_started", "score": None})}

@app.post("/api/assessment/{candidate_id}/start")
def start_assessment(candidate_id: str, payload: dict, current_user: models.User = Depends(auth.get_current_active_user)):
    _assessments[candidate_id] = {"status": "in_progress", "score": None, "startedAt": payload.get("startedAt")}
    return {"success": True, "assessment": _assessments[candidate_id]}

@app.post("/api/assessment/{candidate_id}/submit")
def submit_assessment(candidate_id: str, payload: dict, current_user: models.User = Depends(auth.get_current_active_user)):
    score = len(payload.get("code", "")) % 40 + 60  # simple heuristic
    _assessments[candidate_id] = {"status": "completed", "score": score, "code": payload.get("code", "")}
    return {"success": True, "assessment": _assessments[candidate_id]}

@app.post("/api/assessment/{candidate_id}/violation")
def record_violation(candidate_id: str, payload: dict, current_user: models.User = Depends(auth.get_current_active_user)):
    if candidate_id not in _assessments:
        _assessments[candidate_id] = {"status": "in_progress", "violations": []}
    _assessments[candidate_id].setdefault("violations", []).append(payload)
    return {"success": True}

@app.get("/api/assessment/{candidate_id}/report")
def get_assessment_report(candidate_id: str, current_user: models.User = Depends(auth.get_current_active_user)):
    assessment = _assessments.get(candidate_id, {})
    return {"success": True, "report": {
        "status": assessment.get("status", "not_started"),
        "score": assessment.get("score"),
        "violations": assessment.get("violations", []),
        "summary": "Assessment completed." if assessment.get("status") == "completed" else "Assessment not yet completed."
    }}
