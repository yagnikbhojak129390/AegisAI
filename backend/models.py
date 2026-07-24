from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, Text, DateTime
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from .database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    
    # Professional Information
    full_name = Column(String, nullable=True)
    dob = Column(String, nullable=True)
    age = Column(Integer, nullable=True)
    education = Column(String, nullable=True)
    passing_year = Column(String, nullable=True)
    experience = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    github_url = Column(String, nullable=True)
    linkedin_url = Column(String, nullable=True)
    
    role = Column(String, default="recruiter") # 'recruiter' or 'candidate'
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Candidate(Base):
    __tablename__ = "candidates"

    id = Column(String, primary_key=True, index=True) # uuid
    name = Column(String)
    email = Column(String, index=True)
    github_url = Column(String, nullable=True)
    linkedin_url = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    resume_text = Column(Text, nullable=True)
    status = Column(String, default="pending")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    uploaded_by = Column(Integer, ForeignKey("users.id"), nullable=True)  # owner recruiter

    analysis = relationship("CandidateAnalysis", back_populates="candidate", uselist=False)

class CandidateAnalysis(Base):
    __tablename__ = "candidate_analyses"

    id = Column(Integer, primary_key=True, index=True)
    candidate_id = Column(String, ForeignKey("candidates.id"), unique=True)
    
    # Trust Score
    overall_score = Column(Float, default=0.0)
    timeline_integrity = Column(Float, default=0.0)
    github_authenticity = Column(Float, default=0.0)
    skills_consistency = Column(Float, default=0.0)
    identity_verification = Column(Float, default=0.0)

    # JSON text fields to store arrays/objects
    red_flags = Column(Text, nullable=True)
    verified_skills = Column(Text, nullable=True)
    
    candidate = relationship("Candidate", back_populates="analysis")
