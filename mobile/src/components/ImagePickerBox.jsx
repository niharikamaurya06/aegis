import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, Platform, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

export default function ImagePickerBox({ selectedImage, onImageSelected, title = 'Choose Photo' }) {

  const pickImageFromGallery = async () => {
    try {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            'Permission Required',
            'Photo library access is needed to select an image for processing.'
          );
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.9,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        onImageSelected(result.assets[0].uri);
      }
    } catch (e) {
      console.warn('Image picker error:', e);
    }
  };

  const takePhotoWithCamera = async () => {
    try {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            'Permission Required',
            'Camera access is needed to capture a photo.'
          );
          return;
        }
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: false,
        quality: 0.9,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        onImageSelected(result.assets[0].uri);
      }
    } catch (e) {
      console.warn('Camera picker error:', e);
    }
  };

  return (
    <View style={styles.container}>
      {selectedImage ? (
        <View style={styles.previewWrapper}>
          <Image source={{ uri: selectedImage }} style={styles.previewImage} resizeMode="contain" />
          <TouchableOpacity style={styles.changeBadge} onPress={pickImageFromGallery}>
            <Text style={styles.changeBadgeText}>Change Photo</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.dropZone}>
          <View style={styles.iconCircle}>
            <Text style={styles.iconSymbol}>📷</Text>
          </View>
          <Text style={styles.dropTitle}>Select image for analysis</Text>
          <Text style={styles.dropSubtitle}>Supports JPG, PNG, WEBP (Max 15MB)</Text>

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.pickerButton} onPress={pickImageFromGallery}>
              <Text style={styles.pickerButtonText}>Photo Library</Text>
            </TouchableOpacity>
            {Platform.OS !== 'web' && (
              <TouchableOpacity style={styles.cameraButton} onPress={takePhotoWithCamera}>
                <Text style={styles.cameraButtonText}>Camera</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  dropZone: {
    padding: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#030712',
    minHeight: 200,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    borderRadius: RADIUS.md,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  iconSymbol: {
    fontSize: 24,
  },
  dropTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  dropSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  actionRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  pickerButton: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primary,
  },
  pickerButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  cameraButton: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: RADIUS.sm,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  cameraButtonText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  previewWrapper: {
    width: '100%',
    height: 240,
    backgroundColor: '#000000',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  changeBadge: {
    position: 'absolute',
    bottom: SPACING.sm,
    right: SPACING.sm,
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: RADIUS.sm,
  },
  changeBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  }
});
