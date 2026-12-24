// Why imported one by one: Vite gives each file a hashed name. no-inline: an inlined picture would put both looks into the JavaScript.
import awsDark from './art/aws-dark.webp?no-inline'
import awsLight from './art/aws-light.webp?no-inline'
import azureDark from './art/azure-dark.webp?no-inline'
import azureLight from './art/azure-light.webp?no-inline'
import gcpDark from './art/gcp-dark.webp?no-inline'
import gcpLight from './art/gcp-light.webp?no-inline'
import designDark from './art/system-design-dark.webp?no-inline'
import designLight from './art/system-design-light.webp?no-inline'

export const ART = {
  'system-design': { light: designLight, dark: designDark },
  aws: { light: awsLight, dark: awsDark },
  azure: { light: azureLight, dark: azureDark },
  gcp: { light: gcpLight, dark: gcpDark },
}
