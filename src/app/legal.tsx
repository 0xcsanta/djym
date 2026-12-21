import { LegalDocScreen } from '@/components/legal/legal-doc-screen';
import { LEGAL_UPDATED, MENTIONS } from '@/constants/legal';

/** Mentions légales (LCEN). */
export default function LegalScreen() {
  return <LegalDocScreen docs={MENTIONS} updatedAt={LEGAL_UPDATED} />;
}
