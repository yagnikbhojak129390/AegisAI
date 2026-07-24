import os
from dotenv import load_dotenv
load_dotenv()
import re
import json
import math
import fitz  # PyMuPDF
import urllib.request
import urllib.error


def extract_text_from_pdf(pdf_path: str) -> str:
    """Uses PyMuPDF to extract text from a PDF file."""
    text = ""
    with fitz.open(pdf_path) as doc:
        for page in doc:
            text += page.get_text("text") + "\n"
    return text.strip()


# ── AI Buzzwords heavily used by ChatGPT/Claude when writing resumes ──────────
AI_BUZZWORDS = [
    'spearheaded', 'orchestrated', 'synergized', 'leveraged', 'utilized',
    'facilitated', 'collaborated', 'passionate', 'dynamic', 'proactive',
    'innovative', 'results-driven', 'detail-oriented', 'self-motivated',
    'team player', 'strategic', 'streamlined', 'optimized', 'enhanced',
    'architected', 'pioneered', 'championed', 'transformed', 'robust',
    'scalable', 'cutting-edge', 'state-of-the-art', 'best practices',
    'synergy', 'bandwidth', 'value-add', 'actionable', 'data-driven',
    'end-to-end', 'mission-critical', 'cross-functional', 'stakeholder',
    'deliverables', 'impactful', 'agile', 'seamless', 'holistic',
    'paradigm', 'ecosystem', 'disruptive', 'visionary', 'thought leader'
]

SKILL_KEYWORDS = [
    'Python', 'JavaScript', 'TypeScript', 'React', 'Node.js', 'Java', 'C++', 'C#',
    'Go', 'Rust', 'Swift', 'Kotlin', 'PHP', 'Ruby', 'SQL', 'MongoDB', 'PostgreSQL',
    'MySQL', 'Redis', 'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure', 'Git', 'REST',
    'GraphQL', 'FastAPI', 'Django', 'Flask', 'Spring', 'Angular', 'Vue', 'TensorFlow',
    'PyTorch', 'Pandas', 'Linux', 'Terraform', 'Machine Learning', 'Deep Learning',
]


# ── Helper Functions ──────────────────────────────────────────────────────────

def count_ai_buzzwords(text):
    text_lower = text.lower()
    found = [w for w in AI_BUZZWORDS if w in text_lower]
    return len(found), found


def sentence_stats(text):
    sentences = re.split(r'(?<=[.!?])\s+', text.strip())
    sentences = [s for s in sentences if len(s.split()) > 2]
    if len(sentences) < 2:
        return 0, 0
    lengths = [len(s.split()) for s in sentences]
    mean = sum(lengths) / len(lengths)
    std = math.sqrt(sum((l - mean) ** 2 for l in lengths) / len(lengths))
    return mean, std


def vocabulary_richness(text):
    words = re.findall(r'\b[a-z]+\b', text.lower())
    if not words:
        return 0
    return len(set(words)) / len(words)


def has_real_metrics(text):
    return bool(re.search(
        r'\b\d+[\.,]?\d*\s*(%|x|k|M|users|requests|hours|ms|GB|TB|USD|\$|employees|repos|commits)',
        text, re.IGNORECASE
    ))


def count_date_ranges(text):
    return len(re.findall(
        r'\b(20\d{2}|19\d{2})\s*[-]\s*(20\d{2}|19\d{2}|present|current|now)',
        text, re.IGNORECASE
    ))


def extract_skills(text):
    return [s for s in SKILL_KEYWORDS if re.search(r'\b' + re.escape(s) + r'\b', text, re.IGNORECASE)] or ['General Skills']


def extract_name_email(text):
    email_match = re.search(r'[\w.+-]+@[\w-]+\.[a-z]{2,}', text, re.IGNORECASE)
    email = email_match.group(0) if email_match else "unknown@example.com"
    lines = [l.strip() for l in text.split('\n') if l.strip()]
    name = "Unknown Candidate"
    for line in lines[:6]:
        words = line.split()
        if 2 <= len(words) <= 4 and all(w and w[0].isupper() for w in words):
            name = line
            break
    return name, email


def extract_github_username(text):
    """Extract a GitHub username from resume text."""
    # Match patterns like github.com/username
    match = re.search(r'github\.com/([a-zA-Z0-9\-]+)', text, re.IGNORECASE)
    if match:
        username = match.group(1)
        # Filter out common false positives
        if username.lower() not in ('in', 'com', 'org', 'io', 'features', 'about', 'login', 'signup'):
            return username
    return None


def verify_github_profile(username):
    """
    Calls the public GitHub API to verify if an account is real and active.
    Returns a dict with score (0-100) and details.
    No API key needed for basic public data.
    """
    if not username:
        return {"score": 35, "exists": False, "repos": 0, "followers": 0, "detail": "No GitHub link found in resume."}

    try:
        url = f"https://api.github.com/users/{username}"
        req = urllib.request.Request(url, headers={"User-Agent": "AegisAI-Verifier/1.0"})
        with urllib.request.urlopen(req, timeout=5) as response:
            data = json.loads(response.read().decode())

        repos = data.get("public_repos", 0)
        followers = data.get("followers", 0)
        created = data.get("created_at", "")
        bio = data.get("bio") or ""

        # Score based on account activity
        score = 40  # base for existing account
        if repos >= 10:
            score += 30
        elif repos >= 5:
            score += 20
        elif repos >= 1:
            score += 10

        if followers >= 50:
            score += 20
        elif followers >= 10:
            score += 12
        elif followers >= 1:
            score += 5

        if bio:
            score += 5

        # Old accounts are more trustworthy
        if "2015" in created or "2016" in created or "2017" in created or "2018" in created:
            score += 5

        score = min(score, 98)

        detail = f"GitHub: @{username} | {repos} repos | {followers} followers"
        print(f"[AegisAI] GitHub verified: {detail}")
        return {"score": score, "exists": True, "repos": repos, "followers": followers, "detail": detail}

    except urllib.error.HTTPError as e:
        if e.code == 404:
            print(f"[AegisAI] GitHub username '{username}' does not exist (404).")
            return {"score": 10, "exists": False, "repos": 0, "followers": 0, "detail": f"GitHub account @{username} not found. Possibly fake."}
        print(f"[AegisAI] GitHub API HTTP error: {e.code}")
        return {"score": 50, "exists": None, "repos": 0, "followers": 0, "detail": "GitHub API temporarily unavailable."}
    except Exception as e:
        print(f"[AegisAI] GitHub check failed: {e}")
        return {"score": 50, "exists": None, "repos": 0, "followers": 0, "detail": "Could not verify GitHub profile."}


# ── Main Analysis Function ────────────────────────────────────────────────────

def analyze_resume_with_groq(resume_text, recruiter_github=None):
    """
    Analyzes a resume.
    1. Tries Groq API if GROQ_API_KEY is set and quota available.
    2. Falls back to local linguistic heuristics.
    3. Always runs real GitHub profile verification using public GitHub API.
    
    recruiter_github: the registered recruiter's github_url (passed from main.py)
    """
    api_key = os.environ.get("GROQ_API_KEY")

    base_result = None

    if api_key:
        try:
            from groq import Groq
            client = Groq(api_key=api_key)
            prompt = f"""
You are an expert tech recruiter AI named AegisAI. Analyze the following candidate resume.
Your PRIMARY GOAL is to detect if this resume is AI-generated (e.g. ChatGPT, Claude).

CRITICAL SCORING RULES:
1. If the resume reads like generic AI text (overuse of spearheaded, orchestrated, leveraged, synergized, flawless but vague formatting), flag it as ai_generated with high severity.
2. If AI-generated: overall trustScore MUST be between 25 and 48. NEVER give high scores to AI-generated content.
3. If genuine human-written with real verifiable metrics: score above 85.
4. Penalize timelineIntegrity for gaps or overlaps.
5. Penalize skillsConsistency if claimed skills do not match experience.

Return ONLY a raw JSON object with no markdown in this exact structure:
{{"name":"...","email":"...","skills":[],"trustScore":{{"overall":0,"timelineIntegrity":0,"githubAuthenticity":0,"skillsConsistency":0,"identityVerification":0}},"flags":[{{"id":"...","category":"timeline|ai_generated|skills_mismatch","severity":"high|medium|low","title":"...","description":"...","evidence":"..."}}],"strengths":[]}}

Resume:
{resume_text}
"""
            chat_completion = client.chat.completions.create(
                messages=[
                    {"role": "user", "content": prompt}
                ],
                model="llama3-70b-8192",
            )
            json_str = chat_completion.choices[0].message.content.strip()
            for prefix in ['```json', '```']:
                if json_str.startswith(prefix):
                    json_str = json_str[len(prefix):]
            if json_str.endswith('```'):
                json_str = json_str[:-3]
            base_result = json.loads(json_str.strip())
            print("[AegisAI] Groq API analysis successful.")
        except Exception as e:
            print(f"[AegisAI] Groq API unavailable ({e.__class__.__name__}). Using local heuristic engine.")

    # ── Local Heuristic Engine ────────────────────────────────────────────────
    if base_result is None:
        print("[AegisAI] Running local heuristic AI-detection engine...")
        text = resume_text

        buzzword_count, buzzwords_found = count_ai_buzzwords(text)
        avg_len, sent_std = sentence_stats(text)
        vocab_ratio = vocabulary_richness(text)
        metrics_present = has_real_metrics(text)
        timeline_entries = count_date_ranges(text)
        word_count = len(text.split())
        skills = extract_skills(text)

        ai_penalty = 0
        if buzzword_count >= 12:
            ai_penalty += 55
        elif buzzword_count >= 8:
            ai_penalty += 40
        elif buzzword_count >= 5:
            ai_penalty += 25
        elif buzzword_count >= 3:
            ai_penalty += 10

        if sent_std < 3 and word_count > 100:
            ai_penalty += 22
        elif sent_std < 5 and word_count > 100:
            ai_penalty += 12

        if not metrics_present:
            ai_penalty += 18

        if vocab_ratio < 0.30:
            ai_penalty += 10
        elif vocab_ratio < 0.38:
            ai_penalty += 5

        ai_penalty = min(ai_penalty, 90)
        authenticity_score = max(100 - ai_penalty, 10)

        timeline_score = min(100, 40 + (timeline_entries * 15) + (10 if metrics_present else 0))
        skills_score = min(100, 55 + (len(skills) * 3))
        identity_score = 85 if re.search(r'[\w.+-]+@[\w-]+\.[a-z]{2,}', text) else 45

        flags = []
        if buzzword_count >= 5:
            flags.append({
                "id": "flag-ai-001",
                "category": "ai_generated",
                "severity": "high" if buzzword_count >= 8 else "medium",
                "title": "AI-Generated Content Detected",
                "description": f"Resume contains {buzzword_count} AI-typical buzzwords common in ChatGPT/Claude-generated resumes.",
                "evidence": f"Found: {', '.join(buzzwords_found[:6])}"
            })
        if not metrics_present:
            flags.append({
                "id": "flag-metrics-001",
                "category": "skills_mismatch",
                "severity": "medium",
                "title": "No Quantifiable Achievements",
                "description": "Resume lacks specific numbers or metrics to validate impact claims.",
                "evidence": "No patterns like 30%, 10000 users, or $1M revenue found."
            })
        if sent_std < 4 and word_count > 150:
            flags.append({
                "id": "flag-style-001",
                "category": "ai_generated",
                "severity": "low",
                "title": "Overly Uniform Writing Style",
                "description": "Sentence lengths are unusually uniform, a key indicator of AI prose.",
                "evidence": f"Sentence length std deviation: {sent_std:.1f} (human avg: 8-15)"
            })
        if timeline_entries == 0:
            flags.append({
                "id": "flag-timeline-001",
                "category": "timeline",
                "severity": "medium",
                "title": "No Employment Timeline Found",
                "description": "No clear date ranges found for employment history.",
                "evidence": "No patterns like 2021-2023 or 2022-Present detected."
            })

        strengths = []
        if metrics_present:
            strengths.append("Includes quantified, verifiable achievements")
        if timeline_entries >= 2:
            strengths.append("Clear, well-structured employment history")
        if len(skills) >= 6:
            strengths.append("Strong and diverse technical skill set")
        if vocab_ratio > 0.45:
            strengths.append("Rich vocabulary suggesting authentic authorship")
        if buzzword_count <= 2:
            strengths.append("Writing style appears natural and human-authored")
        if not strengths:
            strengths = ["Resume submitted for evaluation"]

        name, email = extract_name_email(text)

        base_result = {
            "name": name,
            "email": email,
            "skills": skills,
            "trustScore": {
                "overall": int(authenticity_score * 0.50 + timeline_score * 0.20 + 50 * 0.15 + skills_score * 0.10 + identity_score * 0.05),
                "timelineIntegrity": timeline_score,
                "githubAuthenticity": 50,  # placeholder, overwritten below
                "skillsConsistency": skills_score,
                "identityVerification": identity_score
            },
            "flags": flags,
            "strengths": strengths
        }

        print(f"[AegisAI] Overall={base_result['trustScore']['overall']} | Buzzwords={buzzword_count} | StdDev={sent_std:.1f} | Vocab={vocab_ratio:.2f}")

    # ── GitHub Verification (always runs, regardless of Gemini or heuristics) ──
    github_username = extract_github_username(resume_text)
    github_data = verify_github_profile(github_username)

    # Override the githubAuthenticity score with real data
    base_result["trustScore"]["githubAuthenticity"] = github_data["score"]

    # Add GitHub flag if profile doesn't exist
    if github_data["exists"] is False and github_username:
        base_result["flags"].append({
            "id": "flag-github-001",
            "category": "identity",
            "severity": "high",
            "title": "GitHub Profile Does Not Exist",
            "description": f"The GitHub username @{github_username} listed in the resume returns a 404 error.",
            "evidence": github_data["detail"]
        })
    elif github_data["exists"] is True:
        base_result["strengths"].append(github_data["detail"])

    # Recompute overall score with real GitHub data
    ts = base_result["trustScore"]
    ts["overall"] = int(
        ts.get("overall", 60) * 0.40 +
        ts["timelineIntegrity"] * 0.20 +
        ts["githubAuthenticity"] * 0.20 +
        ts["skillsConsistency"] * 0.10 +
        ts["identityVerification"] * 0.10
    )

    return base_result
