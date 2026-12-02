'use client';

import { useState } from 'react';

import { IMember } from '@/types/members.types';
import { IUserInfo } from '@/types/shared.types';

import { DetailsSection, DetailsSectionHeader } from '@/components/common/profile/DetailsSection';

import { getFirstName } from './utils/getFirstName';

import { useCanRequestTime } from './useCanRequestTime';

import { RequestTimeModal } from './components/RequestTimeModal';
import { RequestTimeButton } from './components/RequestTimeButton';

import s from './RequestTimeSection.module.scss';

interface Props {
  member: IMember;
  userInfo: IUserInfo | null;
}

export function RequestTimeSection(props: Props) {
  const { member, userInfo } = props;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isRequested, setIsRequested] = useState(false);
  const canRequestTime = useCanRequestTime({ member, userInfo });
  const firstName = getFirstName(member.name);

  if (!canRequestTime) {
    return null;
  }

  const markRequested = () => {
    setIsRequested(true);
    setIsModalOpen(false);
  };

  return (
    <DetailsSection>
      <DetailsSectionHeader title="Office Hours" />
      <div className={s.row}>
        <p className={s.lede}>
          {isRequested
            ? `We emailed ${firstName} your request. They'll reply to you directly.`
            : `${firstName} hasn't set up office hours yet. Ask for a time, and we'll email ${firstName} your note.`}
        </p>
        <RequestTimeButton isRequested={isRequested} onClick={() => setIsModalOpen(true)} className={s.button} />
      </div>
      {isModalOpen && <RequestTimeModal member={member} onSent={markRequested} onClose={() => setIsModalOpen(false)} />}
    </DetailsSection>
  );
}
