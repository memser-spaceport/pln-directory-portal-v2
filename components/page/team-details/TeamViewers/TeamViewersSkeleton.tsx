import s from './TeamViewers.module.scss';

/**
 * The viewers page while it loads. Its own, because without one this route
 * inherits the team profile's skeleton, which promises a different page.
 */
export function TeamViewersSkeleton() {
  return (
    <div className={s.page} aria-busy="true" aria-label="Loading viewers">
      <div className={s.header}>
        <div className={`${s.skeleton} ${s.skeletonBack}`} />
        <div className={s.titleBlock}>
          <div className={`${s.skeleton} ${s.skeletonTitle}`} />
          <div className={`${s.skeleton} ${s.skeletonSubtitle}`} />
        </div>
      </div>
      <div className={s.main}>
        <div className={s.list}>
          <div className={s.listHeader}>
            <div className={`${s.skeleton} ${s.skeletonListTitle}`} />
          </div>
          <ul className={s.rows}>
            {[0, 1, 2].map((index) => (
              <li key={index} className={s.rowItem}>
                <div className={s.row}>
                  <div className={`${s.skeleton} ${s.avatar}`} />
                  <div className={s.rowText}>
                    <div className={`${s.skeleton} ${s.skeletonName}`} />
                    <div className={`${s.skeleton} ${s.skeletonLine}`} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className={s.rail}>
        <div className={`${s.missingCard} ${s.skeletonCard}`} />
      </div>
    </div>
  );
}
