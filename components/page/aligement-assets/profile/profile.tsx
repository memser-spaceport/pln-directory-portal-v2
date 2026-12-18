'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { PillSwitch, type PillSwitchOption } from '@/components/ui/PillSwitch';
import { useProfileData } from '@/services/plaa/hooks/useProfileData';
import ProfileHero from './profile-hero';
import { ProfileOnboardingCard } from './profile-onboarding-card';
import PointsChart from './points-chart';
import SnapshotHistoryTab from './snapshot-history-tab';
import ContributionProfileTab from './contribution-profile-tab';

import styles from './profile.module.css';

type ProfileTabKey = 'snapshots' | 'contribution';

const PROFILE_TABS: PillSwitchOption<ProfileTabKey>[] = [
  { value: 'contribution', label: 'Balance History' },
  { value: 'snapshots', label: 'Snapshot history' },
];

const Profile = () => {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ProfileTabKey>('contribution');
  const data = useProfileData();

  if (!data.identity.isOnboarded) {
    return (
      <ProfileOnboardingCard
        action={
          <button
            className={styles.notOnboardedBtn}
            onClick={() => router.push(`${window.location.pathname}${window.location.search}#login`)}
          >
            Get started
          </button>
        }
      />
    );
  }

  return (
    <div>
      <ProfileHero
        identity={data.identity}
        balance={data.balance}
        balanceStatus={data.balanceStatus}
        pointsThisSnapshot={data.pointsThisSnapshot}
        currentSnapshotLabel={data.currentSnapshotLabel}
      />

      <PillSwitch
        kind="tabs"
        label="Profile history"
        options={PROFILE_TABS}
        value={activeTab}
        onChange={setActiveTab}
        className={styles.tabs}
        optionClassName={styles.tab}
        activeOptionClassName={styles.tabActive}
        pillClassName={styles.tabPill}
      />

      {activeTab === 'snapshots' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 24 }}>
          <PointsChart entries={data.contributionHistory} />
          <SnapshotHistoryTab entries={data.snapshotHistory} />
        </div>
      )}
      {activeTab === 'contribution' && (
        <ContributionProfileTab
          entries={data.contributionHistory}
          currentBalance={data.balanceStatus === 'ready' ? data.balance.plaaBalance : null}
          totalRedeemed={data.balanceStatus === 'ready' ? data.balance.redeemed : null}
        />
      )}
    </div>
  );
};

export default Profile;
