import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestOptions,
	INodeProperties,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, updateDisplayOptions } from 'n8n-workflow';
import { commonFields } from '../common.descriptions';

const properties: INodeProperties[] = [
	{
		displayName: 'Country Code',
		name: 'CountryCode',
		default: '',
		placeholder: '',
		type: 'string',
		description: 'Two-letter ISO 3166-1 country code, set to XX for international',
		required: true,
	},
	{
		displayName: 'Street Address',
		name: 'StreetAddress',
		default: '',
		placeholder: '',
		type: 'string',
		description:
			'Street/house number/building, may include unit/apt. Can also hold the complete address, with parts separated by commas; leave the additional fields empty in that case.',
		required: true,
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		options: [
			{
				displayName: 'Additional Address Info',
				name: 'AdditionalAddressInfo',
				default: '',
				placeholder: '',
				type: 'string',
				description: 'Building/unit/apt/floor',
			},
			{
				displayName: 'City',
				name: 'City',
				default: '',
				placeholder: '',
				type: 'string',
				description: 'City or locality (city, district)',
			},
			{
				displayName: 'Geocoding',
				name: 'Geocoding',
				default: false,
				placeholder: '',
				type: 'boolean',
				description: 'Whether to enable geocoding',
			},
			{
				displayName: 'Locale',
				name: 'Locale',
				default: '',
				placeholder: '',
				type: 'string',
				description:
					'Output language for countries with multiple postal languages. Use only to translate addresses; leave empty for address validation.',
			},
			{
				displayName: 'Output Charset',
				name: 'OutputCharset',
				default: 'utf-8',
				type: 'options',
				options: [
					{
						name: 'us-ascii',
						value: 'us-ascii',
					},
					{
						name: 'utf-8',
						value: 'utf-8',
					},
				],
				description: 'Output character set [us-ascii|utf-8]',
			},
			{
				displayName: 'Postal Code',
				name: 'PostalCode',
				default: '',
				placeholder: '',
				type: 'string',
				description: 'ZIP/postal code',
			},
			{
				displayName: 'State',
				name: 'State',
				default: '',
				placeholder: '',
				type: 'string',
				description: 'State/province',
			},
			{
				displayName: 'Street Number',
				name: 'StreetNumber',
				default: '',
				placeholder: '',
				type: 'string',
				description: 'House number/building, can be part of Street Address or provided separately',
			},
			commonFields.Timeout,
		],
	},
];

const displayOptions = {
	show: {
		resource: ['address'],
		operation: ['validate'],
	},
};

export const description = updateDisplayOptions(displayOptions, properties);

export async function execute(this: IExecuteFunctions, itemIndex: number): Promise<IDataObject> {
	const additionalFields = this.getNodeParameter('additionalFields', itemIndex, {}) as IDataObject;
	const options: IHttpRequestOptions = {
		method: 'GET',
		baseURL: 'https://api.address-validator.net',
		url: '/api/verify',
		qs: {
			StreetAddress: this.getNodeParameter('StreetAddress', itemIndex, ''),
			CountryCode: this.getNodeParameter('CountryCode', itemIndex, ''),
			...additionalFields,
		},
		json: true,
	};

	let response: IDataObject;
	try {
		response = await this.helpers.httpRequestWithAuthentication.call(
			this,
			'byteplantAddressValidatorApi',
			options,
		);
	} catch (error) {
		throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex });
	}

	const { ratelimit_remain, ratelimit_seconds, status, ...rest } = response;
	if (status === 'API_KEY_INVALID_OR_DEPLETED') {
		throw new NodeApiError(this.getNode(), response as JsonObject, {
			message: 'API key invalid or depleted',
			itemIndex,
		});
	}

	return { status, ...rest };
}
