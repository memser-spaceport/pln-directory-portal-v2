import { Metadata } from 'next';
import ItemDetailContainer from '@/components/page/aligement-assets/feedback/item-detail-container';

export const metadata: Metadata = {
  title: 'Feedback | PL Alignment Asset',
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ItemDetailContainer id={id} />;
}
