// Shared cuisine option data for the cuisine picker (value + clay image, PHASE4_ROWS.md
// row 36). Labels come from onboarding.cuisine.options.<value> in the locale files.
// Metro picks the @2x or @3x copy of each image.
import type { ImageSourcePropType } from 'react-native';

import type { CuisineType } from '@/lib/types';

export type CuisineOption = { value: CuisineType; image: ImageSourcePropType };

export const CUISINE_OPTIONS: CuisineOption[] = [
  { value: 'south_asian', image: require('../../../assets/onboarding/cuisine_south_asian.png') },
  { value: 'east_asian', image: require('../../../assets/onboarding/cuisine_east_asian.png') },
  { value: 'southeast_asian', image: require('../../../assets/onboarding/cuisine_southeast_asian.png') },
  { value: 'middle_eastern', image: require('../../../assets/onboarding/cuisine_middle_eastern.png') },
  { value: 'mediterranean', image: require('../../../assets/onboarding/cuisine_mediterranean.png') },
  { value: 'western', image: require('../../../assets/onboarding/cuisine_western.png') },
  { value: 'african', image: require('../../../assets/onboarding/cuisine_african.png') },
  { value: 'latin_american', image: require('../../../assets/onboarding/cuisine_latin_american.png') },
];
