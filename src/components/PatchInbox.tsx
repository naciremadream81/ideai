/**
 * Patch Inbox Component
 * Displays pending patches and allows review/approval with auto-apply option
 */

import { useEffect, useState } from 'react';
import { useWorkspaceStore } from '../stores/workspace';
import useSettingsStore from '../stores/settings';
import DiffViewer from './DiffViewer';

export default function PatchInbox() {
  const { patches, selectedPatchId, selectPatch, loadPatches, applyPatch } = useWorkspaceStore();
  const { ai } = useSettingsStore();
  const [autoApplyConfirmed, setAutoApplyConfirmed] = useState(false);

  useEffect(() => {
    loadPatches();
    // Refresh patches periodically
    const interval = setInterval(loadPatches, 5000);
    return () => clearInterval(interval);
  }, [loadPatches]);

  const selectedPatch = patches.find((p) => p.id === selectedPatchId);
  const pendingPatches = patches.filter((p) => p.status === 'pending');

  const handleApply = async () => {
    if (selectedPatchId) {
      try {
        await applyPatch(selectedPatchId);
        selectPatch(null);
      } catch (error) {
        console.error('Failed to apply patch:', error);
        alert('Failed to apply patch. Check console for details.');
      }
    }
  };

  const handleAutoApply = async () => {
    if (!ai.autoApplyPatches || !autoApplyConfirmed) {
      return;
    }

    // Apply all approved patches
    const approvedPatches = patches.filter((p) => p.status === 'approved');
    for (const patch of approvedPatches) {
      try {
        await applyPatch(patch.id);
      } catch (error) {
        console.error(`Failed to auto-apply patch ${patch.id}:`, error);
      }
    }
    
    setAutoApplyConfirmed(false);
  };

  // Auto-apply when patches are approved (if enabled)
  useEffect(() => {
    if (ai.autoApplyPatches && pendingPatches.length > 0) {
      const approvedPatches = patches.filter((p) => p.status === 'approved' && !p.applied);
      if (approvedPatches.length > 0) {
        // Show confirmation dialog before auto-applying
        if (!autoApplyConfirmed) {
          const confirmed = confirm(
            `Auto-apply mode is enabled. Apply ${approvedPatches.length} approved patch(es)?\n\n` +
            `Patches:\n${approvedPatches.map(p => `- ${p.title}`).join('\n')}`
          );
          if (confirmed) {
            setAutoApplyConfirmed(true);
          }
        }
      }
    }
  }, [patches, ai.autoApplyPatches, autoApplyConfirmed]);

  useEffect(() => {
    if (autoApplyConfirmed && ai.autoApplyPatches) {
      handleAutoApply();
    }
  }, [autoApplyConfirmed]);

  return (
    <div className="flex flex-col h-full bg-ide-sidebar">
      <div className="p-4 border-b border-ide-border">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">Patch Inbox</h2>
            <p className="text-xs text-ide-text-dim mt-1">
              {pendingPatches.length} pending
            </p>
          </div>
          {ai.autoApplyPatches && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-green-400">Auto-apply</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {patches.length === 0 ? (
          <div className="p-4 text-center text-ide-text-dim text-sm">
            No patches available
          </div>
        ) : (
          <div className="divide-y divide-ide-border">
            {patches.map((patch) => (
              <div
                key={patch.id}
                className={`p-3 cursor-pointer hover:bg-ide-border ${
                  selectedPatchId === patch.id ? 'bg-ide-border' : ''
                }`}
                onClick={() => selectPatch(patch.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-sm font-semibold">{patch.title}</h3>
                    <p className="text-xs text-ide-text-dim mt-1 line-clamp-2">
                      {patch.summary}
                    </p>
                    <div className="flex gap-2 mt-2">
                      {patch.riskFlags.map((flag) => (
                        <span
                          key={flag}
                          className="text-xs px-2 py-0.5 bg-red-500/20 text-red-400 rounded"
                        >
                          {flag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <span
                    className={`text-xs px-2 py-1 rounded ${
                      patch.status === 'pending'
                        ? 'bg-yellow-500/20 text-yellow-400'
                        : patch.status === 'approved'
                        ? 'bg-green-500/20 text-green-400'
                        : 'bg-red-500/20 text-red-400'
                    }`}
                  >
                    {patch.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Patch Details */}
      {selectedPatch && (
        <div className="border-t border-ide-border p-4 space-y-3 max-h-96 overflow-y-auto">
          <div>
            <h3 className="text-sm font-semibold mb-2">{selectedPatch.title}</h3>
            <p className="text-xs text-ide-text-dim">{selectedPatch.summary}</p>
          </div>

          <DiffViewer patch={selectedPatch} />

          <div className="flex gap-2">
            {selectedPatch.status === 'approved' && (
              <button
                onClick={handleApply}
                className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 rounded text-white text-sm"
              >
                {ai.autoApplyPatches ? 'Apply Now' : 'Apply Patch'}
              </button>
            )}
            {selectedPatch.status === 'pending' && !ai.autoApplyPatches && (
              <button
                onClick={() => {
                  // TODO: Implement approval
                  console.log('Approve patch:', selectedPatch.id);
                }}
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded text-white text-sm"
              >
                Approve
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
