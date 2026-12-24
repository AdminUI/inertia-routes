<?php

namespace AdminUI\InertiaRoutes\Tests\Mocks\Controllers;

use AdminUI\InertiaRoutes\Tests\Mocks\Requests\StoreUserRequest;
use Illuminate\Routing\Controller;

class UserController extends Controller
{
	public function store(StoreUserRequest $request)
	{
		return back();
	}
}
