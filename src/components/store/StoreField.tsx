import { useId, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
type FieldProps={label:string;hint?:string;error?:string;fieldKey?:string};
type Props=FieldProps & InputHTMLAttributes<HTMLInputElement>;
export function StoreField({label,hint,error,fieldKey,id:providedId,...props}:Props) {
  const generatedId=useId();const id=providedId||generatedId;
  return <div className="st-field"><label htmlFor={id}>{label}</label><input {...props} id={id} data-store-field={fieldKey} inputMode={props.type==='url'?'url':props.inputMode} autoCapitalize={props.type==='url'?'none':props.autoCapitalize} autoCorrect={props.type==='url'?'off':props.autoCorrect} spellCheck={props.type==='url'?false:props.spellCheck} aria-invalid={Boolean(error)} aria-describedby={[hint?`${id}-hint`:'',error?`${id}-error`:''].filter(Boolean).join(' ')||undefined}/>{hint&&<p id={`${id}-hint`}>{hint}</p>}{error&&<p id={`${id}-error`} className="st-field-error">{error}</p>}</div>;
}
export function StoreTextarea({label,hint,error,fieldKey,id:providedId,...props}:FieldProps&TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const generatedId=useId();const id=providedId||generatedId;
  return <div className="st-field"><label htmlFor={id}>{label}</label><textarea {...props} id={id} data-store-field={fieldKey} aria-invalid={Boolean(error)} aria-describedby={[hint?`${id}-hint`:'',error?`${id}-error`:''].filter(Boolean).join(' ')||undefined}/>{hint&&<p id={`${id}-hint`}>{hint}</p>}{error&&<p id={`${id}-error`} className="st-field-error">{error}</p>}</div>;
}
export function StoreSelect({label,hint,error,fieldKey,id:providedId,options,...props}:FieldProps&SelectHTMLAttributes<HTMLSelectElement>&{options:{value:string;label:string}[]}) {
  const generatedId=useId();const id=providedId||generatedId;
  return <div className="st-field"><label htmlFor={id}>{label}</label><select {...props} id={id} data-store-field={fieldKey} aria-invalid={Boolean(error)} aria-describedby={[hint?`${id}-hint`:'',error?`${id}-error`:''].filter(Boolean).join(' ')||undefined}>{options.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select>{hint&&<p id={`${id}-hint`}>{hint}</p>}{error&&<p id={`${id}-error`} className="st-field-error">{error}</p>}</div>;
}
