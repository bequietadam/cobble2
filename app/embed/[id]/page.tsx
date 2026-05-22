import { CobbleServer } from '@components/SandEditorLoaded';
import SandPreview from '@components/SandPreview';
import getCobble from '@lib/getCobble';

type PageProps = {
  params: Promise<{
    id: string,
  }>
}


export default async function Page(props: PageProps) {
  const params = await props.params;
  const cobbleRaw: unknown = await getCobble(params.id);

  const cobble: CobbleServer = JSON.parse(JSON.stringify(cobbleRaw));



  return (
    <>
      <SandPreview
        cobble={cobble}
        disabled={false}
      />
    </>
  )
}
