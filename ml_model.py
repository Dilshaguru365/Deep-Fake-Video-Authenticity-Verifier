import cv2
import numpy as np
import os
import logging
from tensorflow.keras.applications import EfficientNetB0
from tensorflow.keras.applications.efficientnet import preprocess_input
from tensorflow.keras.models import Model
from tensorflow.keras.layers import GlobalAveragePooling2D, Dense, Dropout, BatchNormalization

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

IMG_SIZE = 128
FRAMES_TO_SAMPLE = 20

def build_model():
    base = EfficientNetB0(weights='imagenet', include_top=False, input_shape=(IMG_SIZE, IMG_SIZE, 3))
    for layer in base.layers[-30:]:
        layer.trainable = True
    for layer in base.layers[:-30]:
        layer.trainable = False
    x = base.output
    x = GlobalAveragePooling2D()(x)
    x = BatchNormalization()(x)
    x = Dense(512, activation='relu')(x)
    x = Dropout(0.5)(x)
    x = Dense(256, activation='relu')(x)
    x = Dropout(0.3)(x)
    output = Dense(1, activation='sigmoid')(x)
    model = Model(inputs=base.input, outputs=output)
    return model

_model = None

def get_model():
    global _model
    if _model is None:
        logger.info('Loading EfficientNetB0 model...')
        _model = build_model()
        model_path = 'deepfake_model.weights.h5'
        if os.path.exists(model_path):
            logger.info('Loading trained weights...')
            _model.load_weights(model_path)
            logger.info('Weights loaded successfully!')
        else:
            logger.warning('No trained weights found.')
    return _model

def extract_frames(video_path, num_frames=FRAMES_TO_SAMPLE):
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise ValueError('Cannot open video: ' + video_path)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    if total_frames <= 0:
        raise ValueError('Video has no frames')
    indices = np.linspace(0, total_frames - 1, num_frames, dtype=int)
    frames = []
    for idx in indices:
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(idx))
        ret, frame = cap.read()
        if ret:
            frames.append(frame)
    cap.release()
    logger.info('Extracted ' + str(len(frames)) + ' frames')
    return frames

def detect_faces(frame):
    frontal = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    faces = frontal.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(30, 30))
    crops = []
    for (x, y, w, h) in faces:
        margin = int(0.25 * w)
        x1 = max(0, x - margin)
        y1 = max(0, y - margin)
        x2 = min(frame.shape[1], x + w + margin)
        y2 = min(frame.shape[0], y + h + margin)
        crop = frame[y1:y2, x1:x2]
        if crop.size > 0:
            crops.append(crop)
    return crops

def preprocess_img(img):
    resized = cv2.resize(img, (IMG_SIZE, IMG_SIZE))
    rgb = cv2.cvtColor(resized, cv2.COLOR_BGR2RGB)
    arr = np.expand_dims(rgb.astype(np.float32), axis=0)
    return preprocess_input(arr)

def fft_fake_score(frame):
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    f = np.fft.fft2(gray)
    fshift = np.fft.fftshift(f)
    magnitude = np.log(np.abs(fshift) + 1)
    h, w = magnitude.shape
    cy, cx = h // 2, w // 2
    size = min(h, w) // 8
    center = magnitude[cy-size:cy+size, cx-size:cx+size]
    outer = magnitude.copy()
    outer[cy-size:cy+size, cx-size:cx+size] = 0
    center_mean = float(np.mean(center))
    outer_mean = float(np.mean(outer[outer > 0]))
    ratio = center_mean / (outer_mean + 1e-8)
    ai_score = float(np.clip((ratio - 1.2) / 0.6, 0, 1))
    logger.info('FFT ratio: ' + str(round(ratio, 4)) + ' -> AI score: ' + str(round(ai_score, 4)))
    return ai_score

def temporal_fake_score(frames):
    if len(frames) < 2:
        return 0.5
    diffs = []
    for i in range(1, len(frames)):
        f1 = cv2.cvtColor(frames[i-1], cv2.COLOR_BGR2GRAY).astype(float)
        f2 = cv2.cvtColor(frames[i], cv2.COLOR_BGR2GRAY).astype(float)
        diff = np.mean(np.abs(f1 - f2))
        diffs.append(diff)
    mean_diff = float(np.mean(diffs))
    std_diff = float(np.std(diffs))
    consistency = std_diff / (mean_diff + 1e-8)
    ai_score = float(np.clip(1.0 - (consistency / 0.5), 0, 1))
    logger.info('Temporal consistency: ' + str(round(consistency, 4)) + ' -> AI score: ' + str(round(ai_score, 4)))
    return ai_score

def dl_fake_score(frames, model):
    all_scores = []
    faces_found = 0
    for frame in frames:
        crops = detect_faces(frame)
        if crops:
            faces_found += len(crops)
            for face in crops:
                score = float(model.predict(preprocess_img(face), verbose=0)[0][0])
                all_scores.append(score)
        else:
            score = float(model.predict(preprocess_img(frame), verbose=0)[0][0])
            all_scores.append(score)
    scores = np.array(all_scores)
    mean_score = float(np.mean(scores))
    max_score = float(np.max(scores))
    std_score = float(np.std(scores))
    real_score = (mean_score * 0.6) + (max_score * 0.2) + (std_score * 0.2)
    fake_score = 1.0 - real_score
    logger.info('DL fake score: ' + str(round(fake_score, 4)) + ' | Faces: ' + str(faces_found))
    return fake_score, faces_found, round(mean_score, 4), round(max_score, 4), round(std_score, 4)

def analyze_video(video_path):
    logger.info('=== Starting combined analysis: ' + video_path + ' ===')
    model = get_model()
    frames = extract_frames(video_path)
    if not frames:
        raise ValueError('No frames extracted')

    logger.info('--- Method 1: Deep Learning ---')
    dl_score, faces_found, mean_s, max_s, std_s = dl_fake_score(frames, model)

    logger.info('--- Method 2: FFT Frequency Analysis ---')
    fft_scores = [fft_fake_score(f) for f in frames]
    fft_score = float(np.mean(fft_scores))

    logger.info('--- Method 3: Temporal Consistency ---')
    temp_score = temporal_fake_score(frames)

    logger.info('DL score: ' + str(round(dl_score, 4)))
    logger.info('FFT score: ' + str(round(fft_score, 4)))
    logger.info('Temporal score: ' + str(round(temp_score, 4)))

    combined = (dl_score * 0.4) + (fft_score * 0.4) + (temp_score * 0.2)
    fake_confidence = round(combined, 4)
    prediction = 'FAKE' if fake_confidence > 0.42 else 'REAL'
    confidence = fake_confidence if prediction == 'FAKE' else round(1.0 - fake_confidence, 4)

    logger.info('=== Combined: ' + str(fake_confidence) + ' -> ' + prediction + ' ===')

    return {
        'prediction': prediction,
        'confidence': confidence,
        'faces_analyzed': faces_found,
        'frames_analyzed': len(frames),
        'mean_score': mean_s,
        'max_score': max_s,
        'std_score': std_s,
        'frame_scores': fft_scores,
        'thumbnail_frame': frames[len(frames) // 2] if frames else None
    }
