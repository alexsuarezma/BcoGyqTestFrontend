import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AppConsts } from '@shared/AppConsts';
import { CategoriesService } from './categories.service';

describe('CategoriesService', () => {
  it('pide las categorías', () => {
    AppConsts.remoteServiceBaseUrl = 'https://api.test';
    TestBed.configureTestingModule({
      providers: [provideExperimentalZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()]
    });
    TestBed.inject(CategoriesService).list().subscribe();
    TestBed.inject(HttpTestingController).expectOne('https://api.test/api/categories').flush([]);
  });
});
