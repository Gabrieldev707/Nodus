import {persistHostBinding,boundIdentity} from './ev14-d-host-identity.mjs'
export const fixtureMetadata={physicalAnchorDigest:'a'.repeat(64),os:'Synthetic Windows',cpu:'Synthetic CPU',ramBytes:8589934592,gpus:['Synthetic GPU'],display:'1920x1080'}
export const fixtureBinding=(root,seriesId,manifestHash='a'.repeat(64))=>persistHostBinding({root,seriesId,manifestHash,headCommit:'b'.repeat(40),metadata:fixtureMetadata,purpose:'TOOLING_QUALIFICATION'})
export const fixtureChild=binding=>boundIdentity(binding)
