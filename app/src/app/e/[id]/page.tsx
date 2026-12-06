import { redirect } from 'next/navigation';

/** Records live at /explore/<id>; this short form is kept for links already shared. */
export default async function RecordAlias({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/explore/${id}`);
}
