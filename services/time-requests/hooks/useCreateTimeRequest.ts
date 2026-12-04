import { useMutation } from '@tanstack/react-query';

import { createTimeRequest } from '../time-requests.service';

export function useCreateTimeRequest() {
  return useMutation({ mutationFn: createTimeRequest });
}
