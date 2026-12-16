/**
 * Party groups (Kassis plan K9). Served on `@kassis/host-sdk/entities` and the root module.
 */
import type { HostComponent } from './component.js';

export type PartyGroupId = string | number;

export interface GroupDetailPanelProps {
  groupId: PartyGroupId;
  open: boolean;
  onClose: () => void;
  onDeleted?: (groupId?: PartyGroupId) => void;
  onViewProfile?: (entityId: string | number) => void;
}
export declare const GroupDetailPanel: HostComponent<GroupDetailPanelProps>;

export interface PartyGroupApi {
  filter: (params?: Record<string, unknown>) => Promise<unknown>;
  get: (id: PartyGroupId, options?: Record<string, unknown>) => Promise<unknown>;
  create: (data: Record<string, unknown>) => Promise<unknown>;
  update: (id: PartyGroupId, data: Record<string, unknown>) => Promise<unknown>;
  delete: (id: PartyGroupId) => Promise<unknown>;
  addMembers: (id: PartyGroupId, entityIds: (string | number)[]) => Promise<unknown>;
  removeMembers: (id: PartyGroupId, entityIds: (string | number)[]) => Promise<unknown>;
  [key: string]: unknown;
}
export declare const PartyGroup: PartyGroupApi;

export interface GroupCreator {
  isOpen: boolean;
  openGroupCreator: (options?: Record<string, unknown>) => void;
  closeGroupCreator: (createdGroup?: unknown) => void;
}
export declare const useGroupCreator: () => GroupCreator;
