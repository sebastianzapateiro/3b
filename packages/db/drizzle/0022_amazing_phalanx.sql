ALTER TABLE "localidades" ADD COLUMN "ciudad" text DEFAULT 'bogota' NOT NULL;--> statement-breakpoint
-- Zonas de Cartagena (ZONAS_CARTAGENA en packages/shared/src/localidades.ts). Van aquí para no depender de db:seed en producción.
INSERT INTO "localidades" ("numero", "nombre", "slug", "es_bogota", "ciudad") VALUES
  (101, 'Centro Histórico, San Diego y Getsemaní', 'cartagena-centro-historico', false, 'cartagena'),
  (102, 'Bocagrande, Castillogrande y El Laguito', 'cartagena-bocagrande', false, 'cartagena'),
  (103, 'Manga', 'cartagena-manga', false, 'cartagena'),
  (104, 'Pie de la Popa, Torices y Lo Amador', 'cartagena-pie-de-la-popa', false, 'cartagena'),
  (105, 'Crespo', 'cartagena-crespo', false, 'cartagena'),
  (106, 'Marbella y Cabrero', 'cartagena-marbella', false, 'cartagena'),
  (107, 'Zona Norte (La Boquilla, Serena del Mar, Barcelona de Indias)', 'cartagena-zona-norte', false, 'cartagena'),
  (108, 'El Bosque y Alto Bosque', 'cartagena-el-bosque', false, 'cartagena'),
  (109, 'Los Alpes, Amberes y España', 'cartagena-los-alpes', false, 'cartagena'),
  (110, 'Olaya Herrera y La Esperanza', 'cartagena-olaya-herrera', false, 'cartagena'),
  (111, 'El Recreo, San Fernando y Los Corales', 'cartagena-el-recreo', false, 'cartagena'),
  (112, 'Blas de Lezo, El Socorro y Ternera', 'cartagena-blas-de-lezo', false, 'cartagena'),
  (113, 'Mamonal y Pasacaballos', 'cartagena-mamonal', false, 'cartagena'),
  (114, 'Turbaco', 'cartagena-turbaco', false, 'cartagena')
ON CONFLICT ("slug") DO NOTHING;
