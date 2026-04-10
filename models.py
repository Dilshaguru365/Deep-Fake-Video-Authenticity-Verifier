from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()

class User(db.Model):
    __tablename__ = "users"
    user_id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(120))
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(255))
    role = db.Column(db.String(20), default="user")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    videos = db.relationship("Video", backref="user", lazy=True)

class Video(db.Model):
    __tablename__ = "videos"
    video_id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.user_id"), nullable=False)

    file_name = db.Column(db.String(255), nullable=False)
    file_path = db.Column(db.String(500))
    file_size = db.Column(db.Integer)
    file_type = db.Column(db.String(50))

    status = db.Column(db.String(30), default="pending")  # pending/processing/done/failed
    uploaded_at = db.Column(db.DateTime, default=datetime.utcnow)

    results = db.relationship("AnalysisResult", backref="video", lazy=True)
    frames = db.relationship("Frame", backref="video", lazy=True)

class AnalysisResult(db.Model):
    __tablename__ = "analysis_results"
    result_id = db.Column(db.Integer, primary_key=True)
    video_id = db.Column(db.Integer, db.ForeignKey("videos.video_id"), nullable=False)

    prediction = db.Column(db.String(10), nullable=False)  # REAL/FAKE
    confidence = db.Column(db.Float, nullable=False)       # 0.0 - 1.0
    model_version = db.Column(db.String(50))
    processed_at = db.Column(db.DateTime, default=datetime.utcnow)
    notes = db.Column(db.Text)

class Frame(db.Model):
    __tablename__ = "frames"
    frame_id = db.Column(db.Integer, primary_key=True)
    video_id = db.Column(db.Integer, db.ForeignKey("videos.video_id"), nullable=False)

    frame_number = db.Column(db.Integer, nullable=False)
    frame_path = db.Column(db.String(500))
    frame_score = db.Column(db.Float)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)