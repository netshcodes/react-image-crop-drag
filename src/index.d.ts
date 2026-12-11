import type * as React from 'react';

export interface Size {
  width: number;
  height: number;
}

export interface Offset {
  x: number;
  y: number;
}

export interface ImageCropViewProps {
  src: string;
  alt?: string;
  containerWidth?: number;
  containerHeight?: number;
  isEditing?: boolean;
  zoom?: number;
  onOffsetChange?: (offset: Offset) => void;
  onLoad?: (size: Size) => void;
  onError?: (error: unknown) => void;
}

declare const ImageCropView: React.FC<ImageCropViewProps>;
export default ImageCropView;
