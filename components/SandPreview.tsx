"use client"
import { SandpackFiles, SandpackLayout, SandpackPreview, SandpackProvider } from '@codesandbox/sandpack-react';
import React from 'react';
import { CobbleServer } from './SandEditorLoaded';
import presets from '@constants/presets';


type SandPreviewProps = {
  cobble: CobbleServer;
  embed?: boolean;
}

export default function SandPreview({ cobble, embed }: SandPreviewProps) {
  const preset = presets[cobble.preset] ?? presets.react;

  if (embed) {
    return (
      <div className="h-full w-full">
        <SandpackProvider
          customSetup={{
            dependencies: preset.dependencies,
            devDependencies: preset.devDependencies,
            entry: preset.entry,
            environment: preset.environment,
          }}
          files={cobble.files as SandpackFiles}
          theme="dark"
          options={{
            externalResources: preset.externalResources,
          }}
          style={{
            height: '100%',
          }}
        >
          <SandpackLayout
            style={{
              border: 'none',
              height: '100%',
            }}
          >
            <SandpackPreview
              showRefreshButton={true}
              showOpenInCodeSandbox={false}
              showRestartButton={false}
              style={{ height: '100%' }}
            />
          </SandpackLayout>
        </SandpackProvider>
      </div>
    )
  }

  return (
    <div style={{ height: '240px', overflow: 'hidden', border: 'none', borderRadius: '24px' }}>
      <SandpackProvider
        customSetup={{
          dependencies: preset.dependencies,
          devDependencies: preset.devDependencies,
          entry: preset.entry,
          environment: preset.environment,
        }}
        files={cobble.files as SandpackFiles}
        theme="dark"
        options={{
          externalResources: preset.externalResources,
          // visibleFiles: ["/App.js", "/Button.js"],
          // activeFile: cobble.activeFile,
        }}
      >
        <SandpackLayout
          style={{
            // flex: '1 1 0'
            // paddingBottom: '20px',
            border: 'none',
          }}
        >
          <SandpackPreview
            showRefreshButton={false}
            showOpenInCodeSandbox={false}
          />
        </SandpackLayout>
      </SandpackProvider>
    </div>
  )
}
