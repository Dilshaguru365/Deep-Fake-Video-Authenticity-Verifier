import os
from datetime import timedelta
from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from dotenv import load_dotenv
from models import db

load_dotenv()

app = Flask(__name__)

app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///deepverify.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'change-me')
app.config['JWT_SECRET_KEY'] = os.environ.get('JWT_SECRET_KEY', 'change-me-jwt')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(days=7)
app.config['MAX_CONTENT_LENGTH'] = 500 * 1024 * 1024

db.init_app(app)
JWTManager(app)
CORS(app)

from routes.auth import auth_bp
from routes.video import video_bp
from routes.analysis import analysis_bp

app.register_blueprint(auth_bp, url_prefix='/api/auth')
app.register_blueprint(video_bp, url_prefix='/api/video')
app.register_blueprint(analysis_bp, url_prefix='/api/analysis')

with app.app_context():
    db.create_all()

if __name__ == '__main__':
    app.run(debug=True)
