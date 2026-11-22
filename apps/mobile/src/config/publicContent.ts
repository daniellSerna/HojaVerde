function configuredValue(value: string | undefined): string {
  return value?.trim() ?? '';
}

export const publicContent = {
  companyName: configuredValue(process.env.EXPO_PUBLIC_COMPANY_NAME),
  welcomeMessage:
    configuredValue(process.env.EXPO_PUBLIC_WELCOME_MESSAGE) ||
    'Te damos la bienvenida. Aquí encontrarás información sobre nuestro espacio.',
  instagramUrl: configuredValue(process.env.EXPO_PUBLIC_INSTAGRAM_URL),
  facebookUrl: configuredValue(process.env.EXPO_PUBLIC_FACEBOOK_URL),
  tiktokUrl: configuredValue(process.env.EXPO_PUBLIC_TIKTOK_URL),
  location: configuredValue(process.env.EXPO_PUBLIC_LOCATION),
  locationUrl: configuredValue(process.env.EXPO_PUBLIC_LOCATION_URL),
};
