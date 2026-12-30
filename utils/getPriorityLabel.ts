// Its own file: `team.utils` imports `next/server`, which a client list has no use for.
export function getPriorityLabel(priority: number | string, full?: boolean): string {
  const priorityLabels: Record<string, string> = {
    '1': 'Priority 1',
    '2': 'Priority 2',
    '3': 'Priority 3',
    '4': 'Priority 4',
    '5': 'Priority 5',
    '99': full ? 'Priority NA (Not Assigned)' : 'Priority NA',
  };

  return priorityLabels[String(priority)] || 'Priority ?';
}
