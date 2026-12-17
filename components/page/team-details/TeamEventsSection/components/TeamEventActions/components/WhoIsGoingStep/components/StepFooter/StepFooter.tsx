import clsx from 'clsx';

import { Button } from '@/components/common/Button';
import m from '@/components/core/UpdatesPanel/IrlGatheringModal/IrlGatheringModal.module.scss';

import s from './StepFooter.module.scss';

interface Props {
  isSaving: boolean;
  canSave: boolean;
  onBack: () => void;
  onSave: () => void;
}

export function StepFooter(props: Props) {
  const { isSaving, canSave, onBack, onSave } = props;

  return (
    <div className={clsx(m.footer, s.stepFooter)}>
      <Button
        type="button"
        style="border"
        variant="neutral"
        size="m"
        className={s.footerButton}
        disabled={isSaving}
        onClick={onBack}
      >
        Back
      </Button>
      <Button
        type="button"
        variant="primary"
        size="m"
        className={s.footerButton}
        disabled={isSaving || !canSave}
        onClick={onSave}
      >
        {isSaving ? 'Saving…' : 'Save'}
      </Button>
    </div>
  );
}
