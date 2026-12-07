// Row 41 · A connected service's own brand mark, drawn from its official file and
// never redrawn or recoloured. A brand whose file the app may not hold yet renders
// nothing. The files, their sources and their rules are listed in BRAND_ASSETS.md.
import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';

export type Brand = 'strava' | 'whoop' | 'appleHealth';

type BrandFile = {
  source: number;
  /** Width over height of the official artwork, so it is never stretched. */
  aspect: number;
  labelKey: 'brand.compatibleWithStrava';
};

const BRAND_FILES: Partial<Record<Brand, BrandFile>> = {
  strava: {
    source: require('../../../assets/brand/strava/api_logo_cptblWith_strava_stack_orange.svg'),
    aspect: 176 / 60,
    labelKey: 'brand.compatibleWithStrava',
  },
};

export type BrandIconProps = {
  brand: Brand;
  /** The mark's height in points; its width follows the artwork. */
  size: number;
};

export function BrandIcon({ brand, size }: BrandIconProps) {
  const { t } = useTranslation();
  const file = BRAND_FILES[brand];
  if (!file) return null;
  return (
    <Image
      source={file.source}
      contentFit="contain"
      accessible
      accessibilityRole="image"
      accessibilityLabel={t(file.labelKey)}
      style={{ height: size, width: size * file.aspect }}
    />
  );
}
