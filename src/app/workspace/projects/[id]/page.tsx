import { CanvasEditor } from "@/components/canvas/canvas-editor";

export default async function ProjectCanvasPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CanvasEditor projectId={id}/>;
}
