// Compile-time check that the published declarations are usable from a strict
// TypeScript project. Run by `npm run typecheck`, never bundled or published.
import type * as React from 'react';

import ImageCropView, {
  ImageCropViewProps,
  Offset,
  Size,
  centerOffset,
  clampOffset,
  coverSize
} from './index';

const required: ImageCropViewProps = { src: 'poster.jpg' };

const onOffsetChange = (offset: Offset) => {
  const { x, y } = offset;
  return x + y;
};

const onLoad = (size: Size) => size.width * size.height;

const onError = (error: unknown) => String(error);

const everything: ImageCropViewProps = {
  src: 'poster.jpg',
  alt: 'Concert poster',
  containerWidth: 800,
  containerHeight: 400,
  isEditing: true,
  zoom: 1.5,
  onOffsetChange,
  onLoad,
  onError
};

export const component: React.FC<ImageCropViewProps> = ImageCropView;
export const props: ImageCropViewProps[] = [required, everything];

const size: Size = coverSize({ width: 1600, height: 400 }, 800, 400, 2);
const offset: Offset = centerOffset(size, 800, 400);
export const clamped: Offset = clampOffset(offset, size, 800, 400);
