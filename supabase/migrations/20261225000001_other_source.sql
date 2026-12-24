-- "Sumber lain" di langkah Uang masuk (frame onboarding desktop 03).
alter table income_sources drop constraint income_sources_kind_check;
alter table income_sources add constraint income_sources_kind_check check (kind in ('parents', 'scholarship', 'parttime', 'other'));
