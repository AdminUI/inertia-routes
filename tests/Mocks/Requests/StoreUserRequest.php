<?php

namespace AdminUI\InertiaRoutes\Tests\Mocks\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreUserRequest extends FormRequest
{
	public function rules(): array
	{
		return [
			'email' => ['required', 'email:rfc', Rule::unique('users', 'email')->ignore(5)],
			'team_id' => ['integer', 'exists:teams,id'],
			'name' => ['string', 'min:2', 'max:50'],
			'status' => ['in:draft,live'],
			'price' => ['decimal:2', 'multiple_of:5'],
			'avatar' => ['file', 'mimetypes:image/png'],
			'reason' => ['required_if:status,draft', 'regex:/^a:b$/'],
			'secret' => ['string', 'confirmed:secret_again'],
		];
	}
}
