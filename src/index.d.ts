import type * as React from 'react';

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
}

declare const ImageCropView: React.FC<ImageCropViewProps>;
export default ImageCropView;
