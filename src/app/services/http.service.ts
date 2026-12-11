import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { env } from '@src/environment';
import { HistoryRequest, HistoryResponse } from '@src/app/website/history/history.models';
import {
  OrganizationCategory,
  OrganizationMember,
  OrganizationMemberRequest,
  OrganizationRequest,
} from '@src/app/website/about/organization/organization.models';
import { PublicDocument } from '@src/app/website/documents/documents.models';
import { VideoPage, VideoQuery } from '@src/app/website/videos/videos.models';

export interface ContactMessageRequest {
  name: string;
  email: string;
  subject: string;
  message: string;
  consent: boolean;
}

export const VOLUNTEER_INTERESTS = [
  'field',
  'events',
  'social_media',
  'media',
  'translation',
  'it',
  'other',
] as const;
export type VolunteerInterest = (typeof VOLUNTEER_INTERESTS)[number];

// One of the 80 municipalities, from the backend's fixed list.
export interface Municipality {
  code: string;
  mk: string;
  sr: string;
  en: string;
}

export interface VolunteerRequest {
  fullName: string;
  municipality: string;
  municipalityCode: string;
  phone: string;
  email: string;
  interests: VolunteerInterest[];
  message: string;
  locale: string;
  consent: boolean;
}

// A local (municipal) organisation, in the visitor's language. Empty
// strings are details the party has not published.
export interface PublicBranch {
  _id: string;
  name: string;
  address: string;
  contactName: string;
  phone: string;
  email: string;
}

@Injectable({
  providedIn: 'root',
})
export class HttpService {
  constructor(private readonly http: HttpClient) {}

  public login(body: unknown): Observable<unknown> {
    return this.http.post(`${env.backendUrl}/${env.backendPrefix}/auth/login`, body);
  }

  public register(body: unknown): Observable<unknown> {
    return this.http.post(`${env.backendUrl}/${env.backendPrefix}/auth/register`, body);
  }

  public verifyAccount(token: string): Observable<unknown> {
    return this.http.get(`${env.backendUrl}/${env.backendPrefix}/auth/verify-account/${token}`);
  }

  public getHistory(
    page: number = 1,
    limit: number = 3,
    locale: string = 'en',
  ): Observable<HistoryResponse> {
    const body: HistoryRequest = {
      page,
      limit,
      locale,
    };

    return this.http.post<HistoryResponse>(`${env.backendUrl}/${env.backendPrefix}/history`, body);
  }

  // Newest first.
  public getVideos(query: VideoQuery = {}): Observable<VideoPage> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) {
        params = params.set(key, String(value));
      }
    }
    return this.http.get<VideoPage>(`${env.backendUrl}/${env.backendPrefix}/videos`, { params });
  }

  public getDocuments(locale: string = 'en'): Observable<PublicDocument[]> {
    return this.http.post<PublicDocument[]>(`${env.backendUrl}/${env.backendPrefix}/documents`, {
      locale,
    });
  }

  public getOrganization(
    locale: string = 'en',
    category?: OrganizationCategory,
  ): Observable<OrganizationMember[]> {
    const body: OrganizationRequest = {
      locale,
      ...(category && { category }),
    };

    return this.http.post<OrganizationMember[]>(
      `${env.backendUrl}/${env.backendPrefix}/organization`,
      body,
    );
  }

  public getOrganizationMember(
    category: OrganizationCategory,
    locale: string = 'en',
  ): Observable<OrganizationMember> {
    return this.postOrganizationMember({ locale, category });
  }

  public getOrganizationMemberById(
    id: string,
    locale: string = 'en',
  ): Observable<OrganizationMember> {
    return this.postOrganizationMember({ locale, id });
  }

  private postOrganizationMember(body: OrganizationMemberRequest): Observable<OrganizationMember> {
    return this.http.post<OrganizationMember>(
      `${env.backendUrl}/${env.backendPrefix}/organization/member`,
      body,
    );
  }

  public getMedia(): Observable<unknown> {
    return this.http.get(`${env.backendUrl}/${env.backendPrefix}/media`);
  }

  public createApplication(body: unknown): Observable<unknown> {
    return this.http.post(`${env.backendUrl}/${env.backendPrefix}/applications/create`, body);
  }

  public previewPartyRules(body: unknown): Observable<Blob> {
    return this.http.post(
      `${env.backendUrl}/${env.backendPrefix}/applications/party-rules-preview`,
      body,
      { responseType: 'blob' },
    );
  }

  public sendContactMessage(body: ContactMessageRequest): Observable<unknown> {
    return this.http.post(`${env.backendUrl}/${env.backendPrefix}/contact`, body);
  }

  public getMunicipalities(): Observable<Municipality[]> {
    return this.http.get<Municipality[]>(`${env.backendUrl}/${env.backendPrefix}/municipalities`);
  }

  public signUpVolunteer(body: VolunteerRequest): Observable<unknown> {
    return this.http.post(`${env.backendUrl}/${env.backendPrefix}/volunteers`, body);
  }

  public getBranches(locale: string = 'en'): Observable<PublicBranch[]> {
    return this.http.get<PublicBranch[]>(`${env.backendUrl}/${env.backendPrefix}/branches`, {
      params: { locale },
    });
  }
}
