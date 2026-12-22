// Positions of the installed parts in scene space, on top of the case's own seats.
import * as THREE from 'three';
import { BOARD_HEIGHTS, BOARD_WIDTH, caseSeats, gpuSlotIndex, slotV } from './case-specs.js';
import { DIMM_U, SOCKET, gpuGeometry } from './part-specs.js';

export function computeLayout(style, board) {
  const seats = caseSeats(style);
  const boardForm = (board?.formFactor || style.maxBoard) === 'mATX' ? 'mATX' : 'ATX';
  const { x0, y0, zb } = seats;
  // u runs along the board toward the front, v down from its top edge, z out of the board.
  const at = (u, v, z = 0) => new THREE.Vector3(x0 + u, y0 - v, zb + z);
  const pcieV = slotV(gpuSlotIndex(boardForm));
  return {
    ...seats,
    boardForm,
    boardW: BOARD_WIDTH,
    boardH: BOARD_HEIGHTS[boardForm],
    at,
    socket: at(...SOCKET),
    ramU: DIMM_U,
    ramV: 0.02,
    pcieV,
    m2V: 0.152,
    gpu: (gpu) => gpuGeometry(gpu, seats, y0 - pcieV),
  };
}
