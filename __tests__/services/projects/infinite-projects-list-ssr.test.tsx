/**
 * @jest-environment node
 */
/**
 * LAB-3659: the server's QueryClient is one per process (providers/QueryProvider.tsx), and on the server React Query
 * keeps a query forever by default. The projects list seeds its query from the server's page 1, so without a gcTime
 * every later server render of the same URL showed the first render's projects.
 */
import { renderToString } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useInfiniteProjectsList } from '@/services/projects/hooks/useInfiniteProjectsList';

jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { error: jest.fn() } }));
jest.mock('@/app/actions/projects.actions', () => ({ getAllProjects: jest.fn() }));

const client = new QueryClient();

function ProjectNames({ name }: { name: string }) {
  const { data } = useInfiniteProjectsList(
    { searchParams: {} },
    { initialData: { items: [{ id: name, name }] as never, total: 1 } },
  );
  return <p>{data.map((project) => (project as unknown as { name: string }).name).join(',')}</p>;
}

const serverRender = (name: string) =>
  renderToString(
    <QueryClientProvider client={client}>
      <ProjectNames name={name} />
    </QueryClientProvider>,
  );

it("each server render of the list shows that render's projects", async () => {
  expect(serverRender('First render')).toContain('First render');
  await new Promise((resolve) => setTimeout(resolve, 0));

  expect(serverRender('Second render')).toContain('Second render');
});
