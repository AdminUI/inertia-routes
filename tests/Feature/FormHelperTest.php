<?php

use AdminUI\InertiaRoutes\InertiaRoutesProvider;
use AdminUI\InertiaRoutes\Tests\Mocks\Controllers\UserController;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Foundation\Auth\User;
use Illuminate\Support\Facades\Route;

const FORM_HELPER_URL = '/inertia-routes/form-helper';

beforeEach(function () {
	Route::post('/users', [UserController::class, 'store'])->name('users.store');
	Route::getRoutes()->refreshNameLookups();
});

function formHelperMiddleware(): array
{
	return collect(Route::getRoutes()->getRoutes())
		->last(fn($route) => $route->uri() === ltrim(FORM_HELPER_URL, '/'))
		->middleware();
}

it('removes database details from unique and exists rules only', function () {
	$this->postJson(FORM_HELPER_URL, ['routeName' => 'users.store'])
		->assertOk()
		->assertExactJson([
			'email' => ['required', 'email:rfc', 'unique'],
			'team_id' => ['integer', 'exists'],
			'name' => ['string', 'min:2', 'max:50'],
			'status' => ['in:draft,live'],
			'price' => ['decimal:2', 'multiple_of:5'],
			'avatar' => ['file', 'mimetypes:image/png'],
			'reason' => ['required_if:status,draft', 'regex:/^a:b$/'],
			'secret' => ['string', 'confirmed:secret_again'],
			'secret_again' => ['string'],
		]);
});

it('has no form helper middleware by default', function () {
	expect(formHelperMiddleware())->toBe([]);
});

it('has no form helper middleware when the config key is missing', function () {
	config(['inertia-routes.form_helper' => null]);
	(new InertiaRoutesProvider($this->app))->boot($this->app->make(Kernel::class));

	expect(formHelperMiddleware())->toBe([]);
});

it('applies the configured form helper middleware', function () {
	config(['inertia-routes.form_helper.middleware' => ['web', 'auth']]);
	(new InertiaRoutesProvider($this->app))->boot($this->app->make(Kernel::class));

	$this->postJson(FORM_HELPER_URL, ['routeName' => 'users.store'])->assertUnauthorized();

	$this->actingAs(new User)
		->postJson(FORM_HELPER_URL, ['routeName' => 'users.store'])
		->assertOk();
});
