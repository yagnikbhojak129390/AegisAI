from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime

class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    dob: Optional[str] = None
    age: Optional[int] = None
    education: Optional[str] = None
    passing_year: Optional[str] = None
    experience: Optional[str] = None
    phone: Optional[str] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    role: str = "recruiter"

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    is_active: bool
    created_at: datetime
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

class TrustScore(BaseModel):
    overall: float
    timelineIntegrity: float
    githubAuthenticity: float
    skillsConsistency: float
    identityVerification: float

class CandidateAnalysisBase(BaseModel):
    trustScore: TrustScore
    red_flags: List[str]
    verified_skills: List[str]

class CandidateBase(BaseModel):
    name: str
    email: EmailStr
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    phone: Optional[str] = None

class CandidateCreate(CandidateBase):
    pass

class CandidateResponse(CandidateBase):
    id: str
    status: str
    created_at: datetime
    class Config:
        from_attributes = True
