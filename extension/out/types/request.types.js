"use strict";
// Request types based on Sparrow's data models
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthAddTo = exports.RequestBodyType = exports.AuthType = exports.RequestMethod = void 0;
var RequestMethod;
(function (RequestMethod) {
    RequestMethod["GET"] = "GET";
    RequestMethod["POST"] = "POST";
    RequestMethod["PUT"] = "PUT";
    RequestMethod["DELETE"] = "DELETE";
    RequestMethod["PATCH"] = "PATCH";
    RequestMethod["HEAD"] = "HEAD";
    RequestMethod["OPTIONS"] = "OPTIONS";
})(RequestMethod || (exports.RequestMethod = RequestMethod = {}));
var AuthType;
(function (AuthType) {
    AuthType["NONE"] = "None";
    AuthType["BEARER"] = "Bearer Token";
    AuthType["BASIC"] = "Basic Auth";
    AuthType["API_KEY"] = "API Key";
})(AuthType || (exports.AuthType = AuthType = {}));
var RequestBodyType;
(function (RequestBodyType) {
    RequestBodyType["NONE"] = "None";
    RequestBodyType["JSON"] = "JSON";
    RequestBodyType["XML"] = "XML";
    RequestBodyType["FORM_DATA"] = "Form Data";
    RequestBodyType["URL_ENCODED"] = "URL Encoded";
    RequestBodyType["RAW"] = "Raw";
    RequestBodyType["BINARY"] = "Binary";
})(RequestBodyType || (exports.RequestBodyType = RequestBodyType = {}));
var AuthAddTo;
(function (AuthAddTo) {
    AuthAddTo["HEADER"] = "Header";
    AuthAddTo["QUERY_PARAM"] = "Query Parameter";
})(AuthAddTo || (exports.AuthAddTo = AuthAddTo = {}));
//# sourceMappingURL=request.types.js.map