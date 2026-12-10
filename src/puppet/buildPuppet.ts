import { Group } from 'three'
import { buildBody, type BodyRig } from './Costume'
import { buildFace, type FaceRig } from './Face'
import { buildHair, type HairRig } from './Hair'
import { shareMaterials } from '../paper/bake'
import { DIM, HEAD_SCALE, ZT } from './spec'

export interface PuppetRig extends BodyRig {
  root: Group
  pelvis: Group
  torso: Group
  headPivot: Group
  headStack: Group
  face: FaceRig
  hair: HairRig
}

/**
 * Assembles the librarian as a hierarchy of rigid paper pieces (no skinning). Each Group is a joint:
 * rotating it swings everything glued below it, exactly like a real paper puppet.
 */
export function buildPuppet(): PuppetRig {
  const root = new Group()
  root.name = 'librarian'

  const pelvis = new Group()
  pelvis.name = 'pelvis'
  pelvis.position.y = DIM.pelvisY
  root.add(pelvis)

  const torso = new Group()
  torso.name = 'torso'
  torso.position.y = DIM.waistRel
  pelvis.add(torso)

  const headPivot = new Group()
  headPivot.name = 'head-pivot'
  headPivot.position.y = DIM.neckTopRel
  headPivot.rotation.order = 'YXZ'
  torso.add(headPivot)

  const headStack = new Group()
  headStack.name = 'head'
  headStack.position.set(0, DIM.headCentre, ZT.head)
  headStack.scale.setScalar(HEAD_SCALE)
  headPivot.add(headStack)

  const face = buildFace()
  const hair = buildHair()
  headStack.add(face.group, hair.group)

  const body = buildBody(pelvis, torso)
  shareMaterials(root)
  return { root, pelvis, torso, headPivot, headStack, face, hair, ...body }
}
