import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { HttpService } from './http.service';
import { env } from '@src/environment';

describe('HttpService', () => {
  let service: HttpService;
  let httpMock: HttpTestingController;
  const api = `${env.backendUrl}/${env.backendPrefix}`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(HttpService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  const expectPost = (url: string, body: unknown) => {
    const req = httpMock.expectOne(url);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({});
  };

  it('posts auth requests', () => {
    service.login({ email: 'a' }).subscribe();
    expectPost(`${api}/auth/login`, { email: 'a' });

    service.register({ email: 'b' }).subscribe();
    expectPost(`${api}/auth/register`, { email: 'b' });
  });

  it('verifies an account with a GET', () => {
    service.verifyAccount('tok').subscribe();
    const req = httpMock.expectOne(`${api}/auth/verify-account/tok`);
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('requests history with defaults and explicit values', () => {
    service.getHistory().subscribe();
    expectPost(`${api}/history`, { page: 1, limit: 3, locale: 'en' });

    service.getHistory(2, 5, 'mk').subscribe();
    expectPost(`${api}/history`, { page: 2, limit: 5, locale: 'mk' });
  });

  it('requests documents for a locale', () => {
    service.getDocuments().subscribe();
    expectPost(`${api}/documents`, { locale: 'en' });
    service.getDocuments('sr').subscribe();
    expectPost(`${api}/documents`, { locale: 'sr' });
  });

  it('only sends the organization category when given', () => {
    service.getOrganization().subscribe();
    expectPost(`${api}/organization`, { locale: 'en' });

    service.getOrganization('mk', 'president').subscribe();
    expectPost(`${api}/organization`, { locale: 'mk', category: 'president' });
  });

  it('looks up a single member by category or id', () => {
    service.getOrganizationMember('president').subscribe();
    expectPost(`${api}/organization/member`, { locale: 'en', category: 'president' });

    service.getOrganizationMemberById('abc', 'sr').subscribe();
    expectPost(`${api}/organization/member`, { locale: 'sr', id: 'abc' });
  });

  it('gets media', () => {
    service.getMedia().subscribe();
    const req = httpMock.expectOne(`${api}/media`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('submits applications and contact messages', () => {
    service.createApplication({ a: 1 }).subscribe();
    expectPost(`${api}/applications/create`, { a: 1 });

    const message = { name: 'n', email: 'e', subject: 's', message: 'm', consent: true };
    service.sendContactMessage(message).subscribe();
    expectPost(`${api}/contact`, message);
  });

  it('requests the party rules preview as a blob', () => {
    let result: Blob | undefined;
    service.previewPartyRules({ firstName: 'A' }).subscribe((blob) => (result = blob));

    const req = httpMock.expectOne(`${api}/applications/party-rules-preview`);
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['%PDF'], { type: 'application/pdf' }));
    expect(result?.type).toBe('application/pdf');
  });
});
