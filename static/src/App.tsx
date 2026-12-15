import { view } from "@forge/bridge";
import { useEffect, useState } from "react";
import { ConfluenceBylineView } from "./components/ConfluenceBylineView";
import { IssueSealView } from "./components/IssueSealView";
import { ProjectReadinessView } from "./components/ProjectReadinessView";

interface ForgeContextShape {
  moduleKey?: string;
  extension?: {
    issue?: { key?: string };
    project?: { key?: string };
    content?: { id?: string };
  };
}

export function App() {
  const [context, setContext] = useState<ForgeContextShape | null>(null);

  useEffect(() => {
    let mounted = true;
    view
      .getContext()
      .then((ctx) => {
        if (mounted) setContext(ctx as ForgeContextShape);
      })
      .catch(() => {
        if (mounted) setContext({ moduleKey: "tether-project-page" });
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (!context) {
    return <div className="compact-shell muted">Initializing Tether...</div>;
  }

  if (context.moduleKey === "tether-issue-panel") {
    return <IssueSealView issueKey={context.extension?.issue?.key ?? ""} />;
  }

  if (context.moduleKey === "tether-confluence-byline") {
    return (
      <ConfluenceBylineView pageId={context.extension?.content?.id ?? ""} />
    );
  }

  return <ProjectReadinessView />;
}