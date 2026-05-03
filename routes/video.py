from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
from models import db, Video, AnalysisResult, Frame
import os

video_bp = Blueprint('video', __name__)

UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), '..', 'backend', 'uploads')
ALLOWED_EXTENSIONS = {'mp4', 'avi', 'mov'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@video_bp.route('/upload', methods=['POST'])
@jwt_required()
def upload_video():
    current_user_id = int(get_jwt_identity())
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400
    file = request.files['file']
    if not file or file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    if not allowed_file(file.filename):
        return jsonify({'error': 'File type not allowed. Use MP4, AVI, or MOV'}), 400
    os.makedirs(UPLOAD_FOLDER, exist_ok=True)
    filename = secure_filename(file.filename)
    file_path = os.path.join(UPLOAD_FOLDER, filename)
    file.save(file_path)
    video = Video(
        user_id=current_user_id,
        file_name=filename,
        file_path=file_path,
        file_size=os.path.getsize(file_path),
        file_type=filename.rsplit('.', 1)[1].lower(),
        status='pending'
    )
    db.session.add(video)
    db.session.commit()
    return jsonify({
        'message': 'Video uploaded successfully',
        'video_id': video.video_id,
        'file_name': video.file_name,
        'status': video.status
    }), 201

@video_bp.route('/list/<int:user_id>', methods=['GET'])
@jwt_required()
def list_videos(user_id):
    current_user_id = int(get_jwt_identity())
    if current_user_id != user_id:
        return jsonify({'error': 'Access denied'}), 403
    videos = Video.query.filter_by(user_id=user_id).all()
    return jsonify([{
        'video_id': v.video_id,
        'file_name': v.file_name,
        'file_size': v.file_size,
        'status': v.status,
        'uploaded_at': v.uploaded_at.isoformat()
    } for v in videos]), 200

@video_bp.route('/<int:video_id>', methods=['GET'])
@jwt_required()
def get_video(video_id):
    current_user_id = int(get_jwt_identity())
    video = Video.query.get_or_404(video_id)
    if video.user_id != current_user_id:
        return jsonify({'error': 'Access denied'}), 403
    return jsonify({
        'video_id': video.video_id,
        'file_name': video.file_name,
        'file_size': video.file_size,
        'file_type': video.file_type,
        'status': video.status,
        'uploaded_at': video.uploaded_at.isoformat()
    }), 200

@video_bp.route('/<int:video_id>', methods=['DELETE'])
@jwt_required()
def delete_video(video_id):
    current_user_id = int(get_jwt_identity())
    video = Video.query.get_or_404(video_id)
    if video.user_id != current_user_id:
        return jsonify({'error': 'Access denied'}), 403
    # Delete file from disk
    if video.file_path and os.path.exists(video.file_path):
        try:
            os.remove(video.file_path)
        except OSError:
            pass
    # Delete related DB records
    Frame.query.filter_by(video_id=video_id).delete()
    AnalysisResult.query.filter_by(video_id=video_id).delete()
    db.session.delete(video)
    db.session.commit()
    return jsonify({'message': 'Video deleted successfully'}), 200
