from flask import Blueprint, jsonify, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db, AnalysisResult, Video, Frame
import os

analysis_bp = Blueprint('analysis', __name__)

THUMBNAIL_FOLDER = os.path.join(os.path.dirname(__file__), '..', 'backend', 'thumbnails')

@analysis_bp.route('/analyze/<int:video_id>', methods=['POST'])
@jwt_required()
def analyze_video(video_id):
    current_user_id = int(get_jwt_identity())
    video = Video.query.get_or_404(video_id)
    if video.user_id != current_user_id:
        return jsonify({'error': 'Access denied'}), 403

    # Clear previous results so re-analysis works cleanly
    Frame.query.filter_by(video_id=video_id).delete()
    AnalysisResult.query.filter_by(video_id=video_id).delete()

    video.status = 'processing'
    db.session.commit()

    try:
        from ml_model import analyze_video as ml_analyze
        result_data = ml_analyze(video.file_path)

        prediction = result_data['prediction']
        confidence = result_data['confidence']
        notes = (
            'Frames analyzed: ' + str(result_data['frames_analyzed']) +
            ' | Faces found: ' + str(result_data['faces_analyzed']) +
            ' | Mean score: ' + str(result_data['mean_score']) +
            ' | Max score: ' + str(result_data['max_score'])
        )
        model_version = 'v1.0-efficientnetb0'

        # Save per-frame scores
        if 'frame_scores' in result_data:
            for i, score in enumerate(result_data['frame_scores']):
                db.session.add(Frame(video_id=video_id, frame_number=i, frame_score=score))

        # Save thumbnail
        if 'thumbnail_frame' in result_data:
            import cv2
            os.makedirs(THUMBNAIL_FOLDER, exist_ok=True)
            thumb_path = os.path.join(THUMBNAIL_FOLDER, str(video_id) + '.jpg')
            cv2.imwrite(thumb_path, result_data['thumbnail_frame'])

    except Exception as e:
        video.status = 'failed'
        db.session.commit()
        return jsonify({'error': 'Analysis failed: ' + str(e)}), 500

    video.status = 'done'
    db.session.add(AnalysisResult(
        video_id=video_id,
        prediction=prediction,
        confidence=confidence,
        model_version=model_version,
        notes=notes
    ))
    db.session.commit()

    return jsonify({
        'video_id': video_id,
        'prediction': prediction,
        'confidence': confidence,
        'model_version': model_version,
        'notes': notes
    }), 200

@analysis_bp.route('/result/<int:video_id>', methods=['GET'])
@jwt_required()
def get_result(video_id):
    current_user_id = int(get_jwt_identity())
    video = Video.query.get_or_404(video_id)
    if video.user_id != current_user_id:
        return jsonify({'error': 'Access denied'}), 403
    result = AnalysisResult.query.filter_by(video_id=video_id).first()
    if not result:
        return jsonify({'error': 'No analysis result found'}), 404
    frames = Frame.query.filter_by(video_id=video_id).order_by(Frame.frame_number).all()
    return jsonify({
        'prediction': result.prediction,
        'confidence': result.confidence,
        'model_version': result.model_version,
        'processed_at': result.processed_at.isoformat(),
        'notes': result.notes,
        'frame_scores': [f.frame_score for f in frames]
    }), 200

@analysis_bp.route('/thumbnail/<int:video_id>', methods=['GET'])
@jwt_required()
def get_thumbnail(video_id):
    current_user_id = int(get_jwt_identity())
    video = Video.query.get_or_404(video_id)
    if video.user_id != current_user_id:
        return jsonify({'error': 'Access denied'}), 403
    thumb_path = os.path.join(THUMBNAIL_FOLDER, str(video_id) + '.jpg')
    if not os.path.exists(thumb_path):
        return jsonify({'error': 'Thumbnail not found'}), 404
    return send_file(thumb_path, mimetype='image/jpeg')

@analysis_bp.route('/history/<int:user_id>', methods=['GET'])
@jwt_required()
def get_history(user_id):
    current_user_id = int(get_jwt_identity())
    if current_user_id != user_id:
        return jsonify({'error': 'Access denied'}), 403
    videos = Video.query.filter_by(user_id=user_id).order_by(Video.uploaded_at.desc()).all()
    history = []
    for v in videos:
        result = AnalysisResult.query.filter_by(video_id=v.video_id).first()
        thumb_path = os.path.join(THUMBNAIL_FOLDER, str(v.video_id) + '.jpg')
        history.append({
            'video_id': v.video_id,
            'file_name': v.file_name,
            'file_size': v.file_size,
            'status': v.status,
            'uploaded_at': v.uploaded_at.isoformat(),
            'prediction': result.prediction if result else None,
            'confidence': result.confidence if result else None,
            'has_thumbnail': os.path.exists(thumb_path)
        })
    return jsonify(history), 200
