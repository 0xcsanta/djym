import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Sheet, SheetAction } from '@/components/ui/sheet';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { PagePadding, Spacing } from '@/constants/theme';
import { useRoutines, type Folder } from '@/lib/routines';

type NameProps = {
  /** absent : nouveau dossier */
  folder?: Folder;
  onBack?: () => void;
  onClose: () => void;
  onDone: (folder: Folder) => void;
};

/** Nom d'un dossier, nouveau ou à renommer. */
export function FolderNameSheet({ folder, onBack, onClose, onDone }: NameProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(folder?.name ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    const { addFolder, renameFolder } = useRoutines.getState();
    const done = folder ? ((await renameFolder(folder.id, name)) ? { ...folder, name: name.trim() } : null) : await addFolder(name);
    setBusy(false);
    if (done) onDone(done);
    else setError(t('routines.offline'));
  };
  return (
    <Sheet visible onClose={onClose} onBack={onBack} title={t(folder ? 'routines.folders.rename' : 'routines.folders.new')}>
      <View style={styles.body}>
        <TextField
          label={t('routines.folders.name')}
          placeholder={t('routines.folders.placeholder')}
          value={name}
          onChangeText={(v) => {
            setName(v);
            setError(null);
          }}
          maxLength={50}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={save}
          error={error}
        />
        <Button label={t('routines.editor.save')} disabled={!name.trim()} loading={busy} onPress={save} />
      </View>
    </Sheet>
  );
}

/** Ce qu'on peut faire d'un dossier : le renommer, ou le supprimer sans toucher à ses routines. */
export function FolderSheet({ folder, onClose, onMessage }: { folder: Folder; onClose: () => void; onMessage: (text: string | null) => void }) {
  const { t } = useTranslation();
  const [step, setStep] = useState<'menu' | 'name' | 'remove'>('menu');
  const [busy, setBusy] = useState(false);
  if (step === 'name') return <FolderNameSheet folder={folder} onBack={() => setStep('menu')} onClose={onClose} onDone={onClose} />;
  if (step === 'remove')
    return (
      <Sheet visible onClose={onClose} onBack={() => setStep('menu')} title={t('routines.deleteTitle', { name: folder.name })}>
        <View style={styles.body}>
          <Text tone="ink2">{t('routines.folders.deleteBody')}</Text>
          <Button
            variant="danger"
            label={t('routines.folders.delete')}
            loading={busy}
            onPress={async () => {
              setBusy(true);
              const ok = await useRoutines.getState().removeFolder(folder.id);
              onMessage(ok ? null : t('routines.offline'));
              onClose();
            }}
          />
        </View>
      </Sheet>
    );
  return (
    <Sheet visible onClose={onClose} title={folder.name}>
      <SheetAction label={t('routines.folders.rename')} icon="create-outline" onPress={() => setStep('name')} />
      <SheetAction label={t('routines.folders.delete')} icon="trash-outline" danger onPress={() => setStep('remove')} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: Spacing.three, paddingHorizontal: PagePadding, paddingBottom: Spacing.two },
});
