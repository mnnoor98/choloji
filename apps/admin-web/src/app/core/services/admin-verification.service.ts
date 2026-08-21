import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type VerificationKind = 'owner'|'driver'|'vehicle';
export interface VerificationListItem { id:string;kind:VerificationKind;fullName:string;mobile:string|null;vehicleRegistration:string;vehicleType:string;status:string;submittedAtUtc:string;decisionReason:string|null;documentCount:number;documentExpirySoon:boolean; }
export interface VerificationDetail { id:string;fullName:string;mobile:string|null;presentAddress:string;permanentAddress:string;emergencyContact:string;licenceCategory:string;licenceExpiresOn:string;vehicleRegistration:string;vehicleType:string;manufacturer:string;model:string;color:string;manufacturingYear:number;status:string;submittedAtUtc:string;decisionReason:string|null;documents:Array<{type:string;expiry:string;status:string}>; }

@Injectable({providedIn:'root'})
export class AdminVerificationService {
  private readonly http=inject(HttpClient);
  private readonly base=`${environment.apiBaseUrl}/api/v1/admin/verification/applications`;
  list(kind:VerificationKind):Observable<{data:VerificationListItem[]}>{return this.http.get<{data:VerificationListItem[]}>(this.base,{params:{kind}});}
  detail(id:string):Observable<{data:VerificationDetail}>{return this.http.get<{data:VerificationDetail}>(`${this.base}/${id}`);}
  decide(id:string,decision:'Approved'|'Rejected'|'CorrectionRequired',reason?:string):Observable<{data:{id:string;status:string;decisionReason:string|null}}>{return this.http.put<{data:{id:string;status:string;decisionReason:string|null}}>(`${this.base}/${id}/decision`,{decision,reason});}
}
