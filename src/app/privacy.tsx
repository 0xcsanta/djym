import { LegalDocScreen } from '@/components/legal/legal-doc-screen';
import { PRIVACY, PRIVACY_UPDATED } from '@/constants/privacy';

/** Politique de confidentialité : accessible connecté ou non (lien depuis l'inscription et le profil). */
export default function PrivacyScreen() {
  return <LegalDocScreen docs={PRIVACY} updatedAt={PRIVACY_UPDATED} />;
}
