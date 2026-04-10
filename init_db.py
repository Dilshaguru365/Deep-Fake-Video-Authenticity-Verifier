from app import app
from models import db, User, Video, AnalysisResult

with app.app_context():
    db.create_all()
    print('✅ Database and tables created successfully!')
