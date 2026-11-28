import { http } from './http';
import type { LinkInfo } from './types';

export interface SelfieUpload {
  token: string;
  photo: Blob;
  faceCount: number | null;
  faceScore: number | null;
  faceCovered: boolean | null;
  attempts: number;
}

export const customerApi = {
  async openLink(token: string) {
    return (await http.get<LinkInfo>(`/links/${encodeURIComponent(token)}`)).data;
  },
  async submitSelfie({ token, photo, faceCount, faceScore, faceCovered, attempts }: SelfieUpload) {
    const form = new FormData();
    form.append('selfie', photo, 'selfie.jpg');
    form.append('faceCount', faceCount === null ? '' : String(faceCount));
    form.append('faceScore', faceScore === null ? '' : faceScore.toFixed(3));
    form.append('faceCovered', faceCovered === null ? '' : String(faceCovered));
    form.append('attempts', String(attempts));
    return (
      await http.post<{ reference: string }>(`/links/${encodeURIComponent(token)}/selfie`, form)
    ).data;
  },
};
