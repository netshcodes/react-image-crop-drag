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

export function coverSize(
  natural: Size | null,
  containerWidth: number,
  containerHeight: number,
  zoom?: number
): Size;

export function centerOffset(size: Size, containerWidth: number, containerHeight: number): Offset;

export function clampOffset(
  offset: Offset,
  size: Size,
  containerWidth: number,
  containerHeight: number
): Offset;
