import os
import numpy as np
import tensorflow as tf
from tensorflow.keras.applications import EfficientNetB0
from tensorflow.keras.applications.efficientnet import preprocess_input
from tensorflow.keras.models import Model
from tensorflow.keras.layers import GlobalAveragePooling2D, Dense, Dropout, BatchNormalization
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.callbacks import ModelCheckpoint, EarlyStopping, ReduceLROnPlateau
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import shutil
import random

IMG_SIZE = 128
BATCH_SIZE = 64
EPOCHS = 20
SAMPLES_PER_CLASS = 15000

TRAIN_PATH = 'dataset/Dataset/Train'
VAL_PATH = 'dataset/Dataset/Test'
LARGE_TRAIN = 'dataset/large_train'
LARGE_VAL = 'dataset/large_val'

def create_large_dataset():
    if os.path.exists(LARGE_TRAIN):
        print('Large dataset already exists, skipping...')
        return
    print('Creating larger balanced dataset...')
    for split, source, n in [(LARGE_TRAIN, TRAIN_PATH, SAMPLES_PER_CLASS), (LARGE_VAL, VAL_PATH, 2000)]:
        for cls in ['Fake', 'Real']:
            src = os.path.join(source, cls)
            dst = os.path.join(split, cls)
            os.makedirs(dst, exist_ok=True)
            files = [f for f in os.listdir(src) if f.lower().endswith(('.jpg','.jpeg','.png'))]
            selected = random.sample(files, min(n, len(files)))
            for f in selected:
                shutil.copy2(os.path.join(src, f), os.path.join(dst, f))
            print('Copied ' + str(len(selected)) + ' files to ' + dst)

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
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=0.0001),
        loss='binary_crossentropy',
        metrics=['accuracy', tf.keras.metrics.AUC(name='auc')]
    )
    return model

def train():
    create_large_dataset()

    train_datagen = ImageDataGenerator(
        preprocessing_function=preprocess_input,
        rotation_range=20,
        horizontal_flip=True,
        zoom_range=0.15,
        brightness_range=[0.8, 1.2],
        width_shift_range=0.1,
        height_shift_range=0.1
    )
    val_datagen = ImageDataGenerator(preprocessing_function=preprocess_input)

    train_gen = train_datagen.flow_from_directory(
        LARGE_TRAIN,
        target_size=(IMG_SIZE, IMG_SIZE),
        batch_size=BATCH_SIZE,
        class_mode='binary'
    )
    val_gen = val_datagen.flow_from_directory(
        LARGE_VAL,
        target_size=(IMG_SIZE, IMG_SIZE),
        batch_size=BATCH_SIZE,
        class_mode='binary'
    )

    print('Class indices:', train_gen.class_indices)
    print('Training samples:', train_gen.samples)
    print('Validation samples:', val_gen.samples)

    model = build_model()

    callbacks = [
        ModelCheckpoint('deepfake_model.weights.h5', save_weights_only=True, save_best_only=True, monitor='val_auc', verbose=1),
        EarlyStopping(patience=5, restore_best_weights=True, monitor='val_auc', verbose=1),
        ReduceLROnPlateau(factor=0.3, patience=2, monitor='val_loss', min_lr=1e-7, verbose=1)
    ]

    print('Starting training on 30000 samples...')
    history = model.fit(train_gen, validation_data=val_gen, epochs=EPOCHS, callbacks=callbacks, verbose=1)

    plt.figure(figsize=(12, 4))
    plt.subplot(1, 2, 1)
    plt.plot(history.history['accuracy'], label='Train Accuracy')
    plt.plot(history.history['val_accuracy'], label='Val Accuracy')
    plt.title('Model Accuracy')
    plt.legend()
    plt.subplot(1, 2, 2)
    plt.plot(history.history['auc'], label='Train AUC')
    plt.plot(history.history['val_auc'], label='Val AUC')
    plt.title('Model AUC')
    plt.legend()
    plt.savefig('training_history.png')
    print('Training complete!')
    print('Best weights saved to deepfake_model.weights.h5')

if __name__ == '__main__':
    train()
