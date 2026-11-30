-- Facturación's base role covers everyone who invoices Basket.tv (journalists,
-- streamers, signal support, other services), not only journalists. The key
-- stays `periodista`: Accesos and facturacion-bp reference it.
UPDATE "auth_app_role"
	SET "label" = 'Colaborador'
	WHERE "app" = 'facturacion' AND "key" = 'periodista';--> statement-breakpoint
UPDATE "auth_app_role"
	SET "description" = 'Carga y gestiona a sus colaboradores.'
	WHERE "app" = 'facturacion' AND "key" = 'coordinador';
