import { LegalDocScreen } from '@/components/legal/legal-doc-screen';
import { LEGAL_UPDATED, TERMS } from '@/constants/legal';

/** Conditions d'utilisation. */
export default function TermsScreen() {
  return <LegalDocScreen docs={TERMS} updatedAt={LEGAL_UPDATED} />;
}
