import { Routes } from '@angular/router';

import { HomeComponent } from '@src/app/website/home/home.component';
import { AuthComponent } from '@src/app/dashboard/auth/auth.component';
import { NotFoundComponent } from '@src/app/shared/components/not-found/not-found.component';
import { DashboardComponent } from '@src/app/dashboard/board/dashboard.component';
import { AuthGuard } from '@src/app/auth.guard';
import { ApplicationFormComponent } from '@src/app/website/application/application-form/application-form.component';
import { AboutComponent } from '@src/app/website/about/about.component';
import { CentralCommitteeComponent } from '@src/app/website/about/central-committee/central-committee.component';
import { ExecutiveCommitteeComponent } from '@src/app/website/about/executive-committee/executive-committee.component';
import { MemberBiographyComponent } from '@src/app/website/about/member-biography/member-biography.component';
import { NewsComponent } from '@src/app/website/news/news.component';
import { NewsDetailComponent } from '@src/app/website/news/news-detail/news-detail.component';
import { ContactComponent } from '@src/app/website/contact/contact.component';
import { WebsiteLayoutComponent } from '@src/app/website/website-layout.component';
import { DashboardLayoutComponent } from '@src/app/dashboard/dashboard-layout.component';
import { AgendaComponent } from '@src/app/website/agenda/agenda.component';
import { HistoryComponent } from '@src/app/website/history/history.component';
import { SdlComponent } from '@src/app/website/about/sdl/sdl.component';
import { MissionVisionComponent } from '@src/app/website/about/mission-vision/mission-vision.component';
import { VideosComponent } from '@src/app/website/videos/videos.component';
import { DocumentsComponent } from '@src/app/website/documents/documents.component';
import { ProgramsComponent } from '@src/app/website/programs/programs.component';
import { UnderConstructionComponent } from '@src/app/shared/components/under-construction/under-construction.component';
import { env } from '@src/environment';

const applicationRoutes: Routes = [
  {
    path: '',
    component: WebsiteLayoutComponent,
    children: [
      {
        path: '',
        component: HomeComponent,
        title: 'PAGE_TITLE_HOME',
        data: { description: 'PAGE_DESC_HOME' },
      },
      {
        path: 'apply',
        component: ApplicationFormComponent,
        title: 'PAGE_TITLE_APPLICATION',
        data: { description: 'PAGE_DESC_APPLICATION' },
      },
      {
        path: 'about',
        component: AboutComponent,
        title: 'PAGE_TITLE_ABOUT',
        data: { description: 'PAGE_DESC_ABOUT' },
      },
      {
        path: 'organization/member/:id',
        component: MemberBiographyComponent,
        title: 'PAGE_TITLE_ABOUT',
        data: { description: 'PAGE_DESC_MEMBER' },
      },
      {
        path: 'organization/president',
        component: MemberBiographyComponent,
        title: 'PAGE_TITLE_PRESIDENT',
        data: { category: 'president', titleKey: 'president', description: 'PAGE_DESC_PRESIDENT' },
      },
      {
        path: 'organization/vice-president',
        component: MemberBiographyComponent,
        title: 'PAGE_TITLE_VICE_PRESIDENT',
        data: {
          category: 'vice-president',
          titleKey: 'vice_president',
          description: 'PAGE_DESC_VICE_PRESIDENT',
        },
      },
      {
        path: 'organization/secretary-general',
        component: MemberBiographyComponent,
        title: 'PAGE_TITLE_SECRETARY_GENERAL',
        data: {
          category: 'secretary-general',
          titleKey: 'secretary_general',
          description: 'PAGE_DESC_SECRETARY_GENERAL',
        },
      },
      {
        path: 'public-information/party-bodies/central-committee',
        component: CentralCommitteeComponent,
        title: 'PAGE_TITLE_CENTRAL_COMMITTEE',
        data: { category: 'central-committee', description: 'PAGE_DESC_CENTRAL_COMMITTEE' },
      },
      {
        path: 'public-information/party-bodies/executive-committee',
        component: ExecutiveCommitteeComponent,
        title: 'PAGE_TITLE_EXECUTIVE_COMMITTEE',
        data: { category: 'executive-committee', description: 'PAGE_DESC_EXECUTIVE_COMMITTEE' },
      },
      {
        path: 'organization/central-committee',
        redirectTo: 'public-information/party-bodies/central-committee',
        pathMatch: 'full',
      },
      {
        path: 'public-information/contact-person',
        component: MemberBiographyComponent,
        title: 'PAGE_TITLE_CONTACT_PERSON',
        data: {
          category: 'contact-person',
          titleKey: 'contact_person',
          description: 'PAGE_DESC_CONTACT_PERSON',
        },
      },
      {
        path: 'public-information/programs',
        component: ProgramsComponent,
        title: 'PAGE_TITLE_PROGRAMS',
        data: { description: 'PAGE_DESC_PROGRAMS' },
      },
      {
        path: 'public-information/documents',
        component: DocumentsComponent,
        title: 'PAGE_TITLE_DOCUMENTS',
        data: { description: 'PAGE_DESC_DOCUMENTS' },
      },
      // {
      //   path: 'organization',
      //   redirectTo: 'about/organization/central-committee',
      //   pathMatch: 'full',
      // },
      {
        path: 'about/sdl',
        component: SdlComponent,
        title: 'PAGE_TITLE_ABOUT_SDL',
        data: { description: 'PAGE_DESC_ABOUT_SDL' },
      },
      {
        path: 'about/mission-vision',
        component: MissionVisionComponent,
        title: 'PAGE_TITLE_MISSION_VISION',
        data: { description: 'PAGE_DESC_MISSION_VISION' },
      },
      {
        path: 'agenda',
        component: AgendaComponent,
        title: 'PAGE_TITLE_AGENDA',
        data: { noindex: true },
      },
      {
        path: 'news',
        component: NewsComponent,
        title: 'PAGE_TITLE_NEWS',
        data: { description: 'PAGE_DESC_NEWS' },
      },
      {
        path: 'news/:slug',
        component: NewsDetailComponent,
        title: 'PAGE_TITLE_NEWS',
        data: { description: 'PAGE_DESC_NEWS' },
      },
      {
        path: 'videos',
        component: VideosComponent,
        title: 'PAGE_TITLE_VIDEOS',
        data: { description: 'PAGE_DESC_VIDEOS' },
      },
      {
        path: 'history',
        component: HistoryComponent,
        title: 'PAGE_TITLE_HISTORY',
        data: { description: 'PAGE_DESC_HISTORY' },
      },
      {
        path: 'contact',
        component: ContactComponent,
        title: 'PAGE_TITLE_CONTACT',
        data: { description: 'PAGE_DESC_CONTACT' },
      },
      {
        path: 'volunteer',
        loadComponent: () =>
          import('@src/app/website/volunteer/volunteer.component').then(
            (m) => m.VolunteerComponent,
          ),
        title: 'PAGE_TITLE_VOLUNTEER',
        data: { description: 'PAGE_DESC_VOLUNTEER' },
      },
      {
        path: 'organization/branches',
        loadComponent: () =>
          import('@src/app/website/branches/branches.component').then((m) => m.BranchesComponent),
        title: 'PAGE_TITLE_BRANCHES',
        data: { description: 'PAGE_DESC_BRANCHES' },
      },
      {
        path: 'privacy',
        loadComponent: () =>
          import('@src/app/website/privacy/privacy.component').then((m) => m.PrivacyComponent),
        title: 'PAGE_TITLE_PRIVACY',
        data: { description: 'PAGE_DESC_PRIVACY' },
      },
      {
        path: 'terms',
        loadComponent: () =>
          import('@src/app/website/terms/terms.component').then((m) => m.TermsComponent),
        title: 'PAGE_TITLE_TERMS',
        data: { description: 'PAGE_DESC_TERMS' },
      },
    ],
  },
  {
    path: 'dashboard',
    component: DashboardLayoutComponent,
    children: [
      {
        path: 'login',
        component: AuthComponent,
        title: 'PAGE_TITLE_SIGN_IN',
        data: { noindex: true },
      },
      {
        path: 'register',
        component: AuthComponent,
        title: 'PAGE_TITLE_REGISTER',
        data: { noindex: true },
      },
      {
        path: 'board',
        component: DashboardComponent,
        canActivate: [AuthGuard],
        title: 'PAGE_TITLE_DASHBOARD',
        data: { noindex: true },
      },
      {
        path: 'verify-account/:token',
        component: AuthComponent,
        title: 'PAGE_TITLE_VERIFY_ACCOUNT',
        data: { noindex: true },
      },
    ],
  },
  {
    path: '**',
    component: NotFoundComponent,
    title: 'PAGE_TITLE_NOT_FOUND',
    data: { noindex: true },
  },
];

export const routes: Routes = env.constructionMode
  ? [
      {
        path: '**',
        component: UnderConstructionComponent,
        title: 'PAGE_TITLE_CONSTRUCTION',
        data: { noindex: true },
      },
    ]
  : applicationRoutes;
